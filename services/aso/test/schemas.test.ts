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
  "keyword_researcher": {
    "store": "apple",
    "locale": "en-GB",
    "keywords": [
      {
        "term": "budget planner",
        "volume_score": 62,
        "difficulty": 48,
        "relevance": 5,
        "intent": "category",
        "current_rank": null
      }
    ],
    "clusters": [
      {
        "name": "plan money",
        "terms": [
          "budget planner"
        ]
      }
    ],
    "notes": "",
    "missing_inputs": []
  },
  "listing_writer": {
    "store": "apple",
    "locale": "en-GB",
    "title": "Pocket Budget: Money Planner",
    "subtitle": "Track bills and savings",
    "keyword_field": "expense,saving,bills",
    "short_description": null,
    "full_description": "Plan your money.",
    "promotional_text": null,
    "whats_new": null,
    "claims_used": [],
    "keywords_targeted": [
      "budget planner"
    ],
    "rationale": "Adds the category term."
  },
  "creative_briefer": {
    "store": "google",
    "locale": "ar-SA",
    "frames": [
      {
        "order": 1,
        "headline": "خطط لميزانيتك",
        "visual": "Home screen",
        "cluster": "plan money"
      }
    ],
    "icon_ideas": [
      "coin"
    ],
    "preview_video": {
      "needed": false,
      "storyboard": []
    },
    "people_shown": false,
    "rtl": true
  },
  "review_replier": {
    "class": "negative",
    "risk": "amber",
    "risk_reasons": [
      "refund request"
    ],
    "is_bug_report": true,
    "bug_summary": "Crash on login, v2.3",
    "language": "en-GB",
    "reply": "Thank you, Sam. We are sorry about the crash.",
    "themes": [
      "login"
    ]
  },
  "experiment_designer": {
    "store": "google",
    "locale": "en-GB",
    "test_type": "icon",
    "hypothesis": "A green icon stands out in the finance category.",
    "variants": [
      {
        "id": "B",
        "change": "green icon"
      }
    ],
    "audience_pct": 50,
    "min_days": 14,
    "primary_metric": "first-time installers",
    "stop_rule": "Stop early only for a technical fault."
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

describe("aso output schemas", () => {
  it.each(names)("%s has a matching prompt and rejects an empty object", (n) => {
    const ref = `aso/${n}@1`;
    expect(loadPrompt(ref).task).toContain(`schema ${ref}`);
    expect(validateOutput(ref, {}).valid).toBe(false);
  });

  it("has a sample for every schema", () => {
    expect(Object.keys(samples).sort()).toEqual([...names].sort());
  });

  it.each(Object.keys(samples))("accepts the %s sample and rejects an extra field", (n) => {
    const ref = `aso/${n}@1`;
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
    const ref = `aso/${names[0]}@1`;
    const { model, system } = buildSystemPrompt(ref, { client_id: "c_1", organization: { name: "Acme" } }, marketRules("GB"));
    expect(model).toMatch(/^claude-/);
    expect(system).toContain("Acme");
    expect(system).toContain(`schema ${ref}`);
  });

  it("throws on an unknown schema ref", () => {
    expect(() => validateOutput("aso/nope@1", {})).toThrow(/Unknown output schema/);
  });
});
