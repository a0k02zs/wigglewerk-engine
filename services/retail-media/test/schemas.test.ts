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
  "catalogue_auditor": {
    "marketplace": "amazon",
    "market": "GB",
    "items": [
      {
        "sku": "TS-9",
        "listing_id": "B0TEST",
        "title_score": 64,
        "issues": [
          {
            "code": "images_few",
            "detail": "3 images"
          }
        ],
        "suppressed": false,
        "buy_box": null
      }
    ],
    "top_fixes": [
      "Add 4 images to TS-9"
    ],
    "missing_inputs": []
  },
  "listing_writer": {
    "marketplace": "noon",
    "locale": "ar-AE",
    "sku": "TS-9",
    "title": "Acme trail shoe",
    "bullets": [
      "Dry feet: waterproof"
    ],
    "description": "A shoe.",
    "backend_terms": "hiking",
    "a_plus_modules": [
      {
        "type": "comparison",
        "headline": "Pick a shoe",
        "body": "Text"
      }
    ],
    "claims_used": [
      "waterproof"
    ],
    "rationale": "Adds the size."
  },
  "keyword_harvester": {
    "add_exact": [
      {
        "term": "trail shoe",
        "from_campaign": "GB_amazon_sp_auto_202612",
        "orders": 3,
        "acos": 0.18
      }
    ],
    "add_negative": [
      {
        "term": "free shoes",
        "match": "exact",
        "reason": "25 clicks, 0 orders"
      }
    ],
    "notes": ""
  },
  "campaign_builder": {
    "marketplace": "amazon",
    "currency": "GBP",
    "campaigns": [
      {
        "name": "GB_amazon_sponsored_products_auto_202701",
        "type": "sponsored_products",
        "targeting": "auto",
        "daily_budget": 40,
        "keywords": [],
        "skus": [
          "TS-9"
        ]
      }
    ],
    "total_daily_budget": 40,
    "assumptions": [
      "Target ACOS 25%"
    ]
  },
  "bid_optimiser": {
    "changes": [
      {
        "entity_id": "kw_1",
        "entity_type": "keyword",
        "action": "lower_bid",
        "from": 1.0,
        "to": 0.85,
        "reason": "ACOS 34% vs 25%"
      }
    ],
    "within_policy": true,
    "flags": []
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

describe("retail_media output schemas", () => {
  it.each(names)("%s has a matching prompt and rejects an empty object", (n) => {
    const ref = `retail_media/${n}@1`;
    expect(loadPrompt(ref).task).toContain(`schema ${ref}`);
    expect(validateOutput(ref, {}).valid).toBe(false);
  });

  it("has a sample for every schema", () => {
    expect(Object.keys(samples).sort()).toEqual([...names].sort());
  });

  it.each(Object.keys(samples))("accepts the %s sample and rejects an extra field", (n) => {
    const ref = `retail_media/${n}@1`;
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
    const ref = `retail_media/${names[0]}@1`;
    const { model, system } = buildSystemPrompt(ref, { client_id: "c_1", organization: { name: "Acme" } }, marketRules("GB"));
    expect(model).toMatch(/^claude-/);
    expect(system).toContain("Acme");
    expect(system).toContain(`schema ${ref}`);
  });

  it("throws on an unknown schema ref", () => {
    expect(() => validateOutput("retail_media/nope@1", {})).toThrow(/Unknown output schema/);
  });
});
