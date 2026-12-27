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
  "show_strategist": {
    "format": "interview",
    "positioning": "For finance leaders who want plain answers.",
    "audience": "CFOs in UK SaaS",
    "episode_length_min": 30,
    "cadence": "every 2 weeks",
    "season_length": 10,
    "segments": [
      "Cold open"
    ],
    "episode_ideas": [
      {
        "title": "Close in 3 days",
        "angle": "Speed",
        "guest_type": "CFO"
      }
    ],
    "distribution": [
      "Apple",
      "Spotify",
      "YouTube"
    ],
    "kpis": [
      "podcast.downloads_30d"
    ]
  },
  "guest_researcher": {
    "candidates": [
      {
        "name": "Sam Lee",
        "role": "CFO",
        "organisation": "Acme",
        "why": "Ran a 3-day close",
        "public_links": [
          "https://example.com/talk"
        ],
        "risk_flags": [],
        "fit_score": 82
      }
    ],
    "invite_draft": "Hi Sam, ...",
    "notes": ""
  },
  "episode_producer": {
    "episode_title": "Close in 3 days",
    "guest_party_id": null,
    "outline": [
      {
        "segment": "Intro",
        "minutes": 3,
        "talking_points": [
          "Why speed"
        ]
      }
    ],
    "questions": [
      "What changed?"
    ],
    "intro_script": "Welcome.",
    "outro_script": "Thanks.",
    "ad_reads": [],
    "fact_checks_needed": []
  },
  "show_notes_writer": {
    "title": "Close the books in 3 days",
    "description": "Sam explains.",
    "chapters": [
      {
        "start": "00:00",
        "title": "Intro"
      }
    ],
    "links": [
      {
        "label": "Acme",
        "url": "https://acme.example"
      }
    ],
    "transcript_summary": "Summary",
    "seo_keywords": [
      "month-end close"
    ],
    "social_posts": [
      {
        "platform": "linkedin",
        "text": "New episode"
      }
    ],
    "disclosures": []
  },
  "clip_picker": {
    "clips": [
      {
        "start": "12:00",
        "end": "12:45",
        "title": "The 3-day rule",
        "hook": "Most teams wait too long.",
        "platform": "linkedin",
        "captions_needed": true,
        "people_shown": [
          "p_guest"
        ]
      }
    ]
  },
  "ad_read_writer": {
    "reads": [
      {
        "length_sec": 30,
        "script": "This episode is sponsored by Acme.",
        "disclosure": "This episode is sponsored by",
        "promo_code": null,
        "claims_used": []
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

describe("podcast output schemas", () => {
  it.each(names)("%s has a matching prompt and rejects an empty object", (n) => {
    const ref = `podcast/${n}@1`;
    expect(loadPrompt(ref).task).toContain(`schema ${ref}`);
    expect(validateOutput(ref, {}).valid).toBe(false);
  });

  it("has a sample for every schema", () => {
    expect(Object.keys(samples).sort()).toEqual([...names].sort());
  });

  it.each(Object.keys(samples))("accepts the %s sample and rejects an extra field", (n) => {
    const ref = `podcast/${n}@1`;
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
    const ref = `podcast/${names[0]}@1`;
    const { model, system } = buildSystemPrompt(ref, { client_id: "c_1", organization: { name: "Acme" } }, marketRules("GB"));
    expect(model).toMatch(/^claude-/);
    expect(system).toContain("Acme");
    expect(system).toContain(`schema ${ref}`);
  });

  it("throws on an unknown schema ref", () => {
    expect(() => validateOutput("podcast/nope@1", {})).toThrow(/Unknown output schema/);
  });
});
