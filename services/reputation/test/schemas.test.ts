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
  "mention_classifier": {
    "items": [
      {
        "id": "m1",
        "sentiment": -0.6,
        "topics": [
          "delivery"
        ],
        "risk": "amber",
        "route": "community_reply",
        "reason": "Late order"
      }
    ],
    "summary": "Quiet hour.",
    "max_risk": "amber"
  },
  "risk_triager": {
    "what_happened": "Posts say an order arrived damaged.",
    "unknowns": [
      "Order number"
    ],
    "severity": 2,
    "holding_statement": "We are aware and are looking into it.",
    "notify_roles": [
      "pr_lead"
    ],
    "questions_for_client": [
      "Any known stock issue?"
    ]
  },
  "fake_review_investigator": {
    "reviews": [
      {
        "id": "r1",
        "verdict": "keep",
        "policy_section": null,
        "policy_quote": null,
        "evidence": [
          "Verified order"
        ],
        "report_text": null
      }
    ]
  },
  "listings_auditor": {
    "mismatches": [
      {
        "platform": "google",
        "location_id": "loc1",
        "field": "phone",
        "shown": "020 1111",
        "true_value": "020 2222",
        "severity": "high"
      }
    ],
    "ai_facts": [],
    "fixes": [
      "Fix the phone on Google"
    ]
  },
  "reputation_strategist": {
    "platforms": [
      "Google"
    ],
    "keywords": [
      "Acme"
    ],
    "alert_rules": [
      {
        "level": "red",
        "rule": "Safety claim"
      }
    ],
    "review_plan": [
      "Ask every customer 3 days after delivery"
    ],
    "targets": [
      {
        "platform": "Google",
        "rating": 4.6,
        "count": 300,
        "reply_rate_pct": 95
      }
    ]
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

describe("reputation output schemas", () => {
  it.each(names)("%s has a matching prompt and rejects an empty object", (n) => {
    const ref = `reputation/${n}@1`;
    expect(loadPrompt(ref).task).toContain(`schema ${ref}`);
    expect(validateOutput(ref, {}).valid).toBe(false);
  });

  it("has a sample for every schema", () => {
    expect(Object.keys(samples).sort()).toEqual([...names].sort());
  });

  it.each(Object.keys(samples))("accepts the %s sample and rejects an extra field", (n) => {
    const ref = `reputation/${n}@1`;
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
    const ref = `reputation/${names[0]}@1`;
    const { model, system } = buildSystemPrompt(ref, { client_id: "c_1", organization: { name: "Acme" } }, marketRules("GB"));
    expect(model).toMatch(/^claude-/);
    expect(system).toContain("Acme");
    expect(system).toContain(`schema ${ref}`);
  });

  it("throws on an unknown schema ref", () => {
    expect(() => validateOutput("reputation/nope@1", {})).toThrow(/Unknown output schema/);
  });
});
