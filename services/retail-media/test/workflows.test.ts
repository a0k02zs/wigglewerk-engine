import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Ajv2020 } from "ajv/dist/2020.js";
import { dir } from "../src/paths.js";
import { loadWorkflows, unresolvedRefs, type Workflow, type WorkflowStep } from "../src/registry.js";

// The engine contracts live in the same repo, so tests read them directly.
const engine = (...p: string[]) => JSON.parse(readFileSync(dir("..", "..", "engine", "contracts", ...p), "utf8"));
const engineSchema = engine("schemas", "workflow-definition.json");
const enums = engine("enums.json");
const workflows = loadWorkflows();

const byId = (wf: Workflow, id: string) => wf.steps.find((s) => s.id === id) as WorkflowStep;
const wfById = (id: string) => workflows.find((w) => w.id === id)!;
const ancestors = (wf: Workflow, id: string): Set<string> => {
  const seen = new Set<string>();
  const walk = (s: string) => {
    for (const n of byId(wf, s)?.needs ?? []) if (!seen.has(n)) { seen.add(n); walk(n); }
  };
  walk(id);
  return seen;
};

describe("retail_media workflows", () => {
  it("has the expected workflows", () => {
    expect(workflows.map((w) => w.id)).toEqual(["retail_media.campaign_assets", "retail_media.listing_optimise", "retail_media.onboard", "retail_media.optimize_daily", "retail_media.weekly_report"]);
  });

  for (const wf of workflows) {
    describe(wf.id, () => {
      it("validates against the engine workflow-definition schema", () => {
        const validate = new Ajv2020({ strict: false }).compile(engineSchema);
        expect(validate(wf), JSON.stringify(validate.errors)).toBe(true);
      });

      it("uses the service code retail_media", () => {
        expect(wf.service).toBe("retail_media");
        expect(enums.services["retail_media"]).toBe(20);
      });

      it("has unique step ids and only points at steps that exist", () => {
        const ids = wf.steps.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const s of wf.steps) {
          for (const n of s.needs ?? []) expect(ids).toContain(n);
          for (const c of s.branch?.cases ?? []) expect(ids).toContain(c.goto);
          if (s.branch?.else) expect(ids).toContain(s.branch.else);
          if (s.gate?.on_changes) expect(ids).toContain(s.gate.on_changes);
        }
      });

      it("resolves every prompt and output schema it names", () => {
        expect(unresolvedRefs(wf)).toEqual([]);
      });

      it("uses only shared approval kinds, roles, tool names and engine actions", () => {
        for (const s of wf.steps.filter((s) => s.gate)) {
          expect(enums.approval_kinds).toContain(s.gate!.approval_kind);
          for (const r of s.gate!.required_roles ?? []) expect(enums.roles).toContain(r);
        }
        for (const s of wf.steps.filter((s) => s.task)) for (const r of s.task!.assignee_roles ?? []) expect(enums.roles).toContain(r);
        for (const s of wf.steps.filter((s) => s.tool)) {
          expect(Object.keys(enums.tool_registry)).toContain(s.tool!.name);
          expect(Object.keys(enums.tool_risk_meaning)).toContain(s.tool!.risk);
          if (s.tool!.name === "engine") expect(Object.keys(enums.engine_actions)).toContain(s.tool!.action);
        }
      });

      it("skips only gates the engine allows to skip", () => {
        for (const s of wf.steps.filter((s) => s.gate?.skip_if)) {
          expect(["copy", "creative", "content", "template"]).toContain(s.gate!.approval_kind);
        }
      });

      it("gets recipients from the engine before any send (engine G5)", () => {
        for (const s of wf.steps.filter((s) => s.tool?.risk === "send")) {
          const before = [...ancestors(wf, s.id)].map((id) => byId(wf, id));
          expect(before.some((t) => t.tool?.name === "engine" && t.tool.action === "audiences.resolve"), `${wf.id}.${s.id}`).toBe(true);
        }
      });

      it("runs a compliance check before every publish (engine G6)", () => {
        for (const s of wf.steps.filter((s) => s.tool?.risk === "send" || s.tool?.risk === "write_external")) {
          const before = [...ancestors(wf, s.id)].map((id) => byId(wf, id));
          expect(before.some((t) => t.check?.kinds?.includes("compliance")), `${wf.id}.${s.id}`).toBe(true);
        }
      });

      it("has a person before every spend (engine G1), signature (G2) or payment (G2)", () => {
        const need: Record<string, string[]> = { spend: ["budget", "budget_change"], sign: ["contract"], pay: ["payout"] };
        for (const s of wf.steps.filter((s) => s.tool && need[s.tool.risk ?? ""])) {
          const kinds = [...ancestors(wf, s.id)].map((id) => byId(wf, id).gate?.approval_kind);
          const ok = need[s.tool!.risk!].some((k) => kinds.includes(k));
          const inPolicy = String(s.name).includes("inside spend policy");
          expect(ok || inPolicy, `${wf.id}.${s.id}`).toBe(true);
        }
      });

      it("never needs a gate or a check before a removal (engine G10)", () => {
        for (const s of wf.steps.filter((s) => s.tool?.risk === "remove")) {
          for (const n of s.needs ?? []) expect(byId(wf, n).type, `${wf.id}.${s.id}`).not.toBe("gate");
        }
      });
    });
  }

  it("is activated by campaigns.launch after the go-live gate", () => {
    const launch = JSON.parse(readFileSync(dir("..", "campaigns", "workflows", "campaigns.launch.json"), "utf8"));
    const step = launch.steps.find((s: WorkflowStep) => s.tool?.name === "retail_media");
    expect(step.tool).toMatchObject({ action: "campaigns.activate", risk: "spend" });
    expect(step.needs).toEqual(["approve_go_live"]);
    expect(wfById("retail_media.campaign_assets").steps.find((s) => s.id === "create")!.tool!.action).toBe("campaigns.create_paused");
  });

});
