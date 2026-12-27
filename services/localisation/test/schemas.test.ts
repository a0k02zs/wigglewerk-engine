import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dir } from "../src/paths.js";
import { loadPreamble, loadPrompt, validateOutput } from "../src/registry.js";
import { buildSystemPrompt } from "../src/prompt.js";
import { marketRules } from "../src/market-rules.js";

const names = readdirSync(dir("schemas"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.replace(/\.json$/, ""));

// One well-formed output per agent. Each must pass its schema, and each must fail with an extra field.
const samples: Record<string, Record<string, unknown>> = {
  "glossary_builder": {
    "target_locale": "de-DE",
    "register": "Sie",
    "terms": [
      {
        "source": "Smart Close",
        "target": "Smart Close",
        "rule": "keep",
        "note": ""
      }
    ],
    "format_rules": [
      "1.234,50 €"
    ],
    "avoid": [],
    "style_notes": [
      "Short sentences"
    ]
  },
  "translator": {
    "segments": [
      {
        "id": "s1",
        "source": "Hi {first_name}",
        "target": "Hallo {first_name}",
        "max_chars": 40,
        "notes": ""
      }
    ],
    "flags": []
  },
  "transcreator": {
    "lines": [
      {
        "id": "h1",
        "options": [
          {
            "text": "Schneller abschließen.",
            "back_translation": "Close faster.",
            "why": "Short and direct"
          }
        ],
        "recommended": 0
      }
    ],
    "cultural_flags": []
  },
  "qa_reviewer": {
    "score": 96,
    "issues": [],
    "needs_native_review": false
  },
  "cultural_reviewer": {
    "verdict": "pass",
    "flags": [],
    "calendar_conflicts": []
  },
  "reporter": {
    "period": "2026-W52",
    "headline": "Steady week.",
    "kpis": [
      {
        "code": "sessions",
        "value": 120,
        "previous": 100,
        "change_pct": 20
      }
    ],
    "wins": [
      "one"
    ],
    "issues": [],
    "next_actions": [
      {
        "action": "Test a new icon",
        "owner_role": "seo_lead",
        "due_days": 7
      }
    ],
    "learnings": [
      "x"
    ]
  }
};

describe("localisation output schemas", () => {
  it.each(names)("%s has a matching prompt and rejects an empty object", (n) => {
    const ref = `localisation/${n}@1`;
    expect(loadPrompt(ref).task).toContain(`schema ${ref}`);
    expect(validateOutput(ref, {}).valid).toBe(false);
  });

  it("has a sample for every schema", () => {
    expect(Object.keys(samples).sort()).toEqual([...names].sort());
  });

  it.each(Object.keys(samples))("accepts the %s sample and rejects an extra field", (n) => {
    const ref = `localisation/${n}@1`;
    const r = validateOutput(ref, samples[n]);
    expect(r.valid, JSON.stringify(r.errors)).toBe(true);
    expect(validateOutput(ref, { ...samples[n], extra_field: 1 }).valid).toBe(false);
  });

  it("preamble carries the brain and market rules slots", () => {
    const p = loadPreamble();
    expect(p).toContain("{brain}");
    expect(p).toContain("{market_rules}");
  });

  it("builds a system prompt with the brain and the market rules", () => {
    const ref = `localisation/${names[0]}@1`;
    const { model, system } = buildSystemPrompt(ref, { client_id: "c_1", organization: { name: "Acme" } }, marketRules("GB"));
    expect(model).toMatch(/^claude-/);
    expect(system).toContain("Acme");
    expect(system).toContain(`schema ${ref}`);
  });

  it("throws on an unknown schema ref", () => {
    expect(() => validateOutput("localisation/nope@1", {})).toThrow(/Unknown output schema/);
  });
});
