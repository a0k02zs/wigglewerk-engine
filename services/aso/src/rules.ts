import { globalRules } from "./market-rules.js";

export type Store = "apple" | "google";

/** Character limits per listing field. The Apple keyword field counts bytes (UTF-8). */
export const LIMITS: Record<Store, Record<string, number>> = {
  apple: { title: 30, subtitle: 30, keyword_field: 100, promotional_text: 170, full_description: 4000, whats_new: 4000 },
  google: { title: 30, short_description: 80, full_description: 4000, whats_new: 500 },
};

/** Store limits for a public reply to a review. */
export const REPLY_LIMIT: Record<Store, number> = { apple: 5970, google: 350 };

export interface Listing {
  title: string;
  subtitle?: string | null;
  keyword_field?: string | null;
  short_description?: string | null;
  full_description?: string | null;
  promotional_text?: string | null;
  whats_new?: string | null;
}

export interface LimitIssue {
  field: string;
  length: number;
  limit: number;
}

const chars = (s: string) => [...s].length;
const bytes = (s: string) => Buffer.byteLength(s, "utf8");

/** Fields that are over the store limit, and fields that the store does not have. */
export function listingIssues(store: Store, listing: Listing): LimitIssue[] {
  const issues: LimitIssue[] = [];
  for (const [field, value] of Object.entries(listing)) {
    if (value == null) continue;
    const limit = LIMITS[store][field];
    if (limit === undefined) {
      issues.push({ field, length: chars(value), limit: 0 });
      continue;
    }
    const length = store === "apple" && field === "keyword_field" ? bytes(value) : chars(value);
    if (length > limit) issues.push({ field, length, limit });
  }
  return issues;
}

const words = (s: string | null | undefined) =>
  (s ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Apple: keyword field words that waste space because the title or the subtitle has them already, or that repeat. */
export function keywordFieldWaste(listing: Listing): string[] {
  const indexed = new Set([...words(listing.title), ...words(listing.subtitle)]);
  const seen = new Set<string>();
  const waste: string[] = [];
  for (const raw of (listing.keyword_field ?? "").split(",")) {
    const term = raw.trim().toLowerCase();
    if (!term) continue;
    if (raw !== raw.trim()) waste.push(`space:${term}`);
    if (indexed.has(term) || seen.has(term)) waste.push(term);
    seen.add(term);
  }
  return waste;
}

/** Terms from a competitor list that appear in any listing field. Store rules forbid them. */
export function competitorTerms(listing: Listing, competitors: string[]): string[] {
  const text = Object.values(listing).filter(Boolean).join(" ").toLowerCase();
  return competitors.filter((c) => text.includes(c.toLowerCase()));
}

export type ReplyRoute = "escalate" | "approve" | "auto";

/** Where a review reply goes: red risk to a person, negative or amber to approval, the rest after the trial. */
export function replyRoute(r: { rating: number; risk: "green" | "amber" | "red" }, trialPassed: boolean, brandScore: number): ReplyRoute {
  if (r.risk === "red") return "escalate";
  if (r.rating <= 2 || r.risk === "amber") return "approve";
  return trialPassed && brandScore >= globalRules.auto_reply_min_brand_score ? "auto" : "approve";
}

export interface Arm {
  visitors: number;
  installs: number;
}

export type Verdict = "continue" | "variant_wins" | "control_wins" | "no_difference";

/**
 * Result of a listing test with a 2-proportion z-test at 95% (|z| >= 1.96).
 * The test continues until both the minimum days and the minimum installs per arm are reached.
 */
export function experimentVerdict(control: Arm, variant: Arm, days: number): Verdict {
  if (days < globalRules.experiment_min_days) return "continue";
  if (Math.min(control.installs, variant.installs) < globalRules.experiment_min_installs_per_arm) return "continue";
  const p1 = control.installs / control.visitors;
  const p2 = variant.installs / variant.visitors;
  const p = (control.installs + variant.installs) / (control.visitors + variant.visitors);
  const se = Math.sqrt(p * (1 - p) * (1 / control.visitors + 1 / variant.visitors));
  if (se === 0) return "no_difference";
  const z = (p2 - p1) / se;
  if (z >= 1.96) return "variant_wins";
  if (z <= -1.96) return "control_wins";
  return "no_difference";
}
