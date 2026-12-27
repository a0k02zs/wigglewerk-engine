import { globalRules, marketRules } from "./market-rules.js";

export type Level = "green" | "amber" | "red";

/** Spike rule: today's negative mentions against the baseline. */
export function alertLevel(today: { mentions: number; negative: number }, baseline: { mentions_per_day: number; negative_share: number }): Level {
  const { spike_amber, spike_red, min_mentions } = globalRules;
  if (today.mentions < min_mentions) return "green";
  const expected = Math.max(1, baseline.mentions_per_day * baseline.negative_share);
  const ratio = today.negative / expected;
  if (ratio >= spike_red) return "red";
  if (ratio >= spike_amber) return "amber";
  return "green";
}

export interface Signals {
  account_age_days: number | null;
  reviews_by_author: number | null;
  verified_purchase: boolean | null;
  duplicate_text: boolean;
  same_day_burst: number;
  mentions_other_business: boolean;
}

/** A score from 0 to 100. 60 or more goes to the investigator. Negative sentiment never adds to it. */
export function fakeReviewScore(s: Signals): number {
  let score = 0;
  if (s.account_age_days !== null && s.account_age_days < 7) score += 20;
  if (s.reviews_by_author === 1) score += 10;
  if (s.verified_purchase === false) score += 15;
  if (s.duplicate_text) score += 30;
  if (s.same_day_burst >= 5) score += 20;
  if (s.mentions_other_business) score += 30;
  return Math.min(100, score);
}

export interface Facts { name: string; address: string; phone: string; website: string }

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, "");
const digits = (v: string) => v.replace(/\D/g, "").replace(/^0+/, "");

/** Name, address and phone (NAP) fields that differ from the brain. Phone numbers compare on their digits. */
export function napMismatches(truth: Facts, shown: Partial<Facts>): (keyof Facts)[] {
  const out: (keyof Facts)[] = [];
  for (const k of ["name", "address", "phone", "website"] as const) {
    const v = shown[k];
    if (v === undefined) continue;
    const same = k === "phone" ? digits(v).endsWith(digits(truth.phone).slice(-9)) : norm(v) === norm(truth[k]);
    if (!same) out.push(k);
  }
  return out;
}

/** Whether the service may ask for a review in this way in this market. */
export function reviewAskAllowed(market: string, ask: { incentive: boolean; only_happy_customers: boolean }): { ok: boolean; reason?: string } {
  const r = marketRules(market);
  if (ask.only_happy_customers && r.gating_banned) return { ok: false, reason: "review gating is not allowed" };
  if (ask.incentive && !r.incentives_allowed) return { ok: false, reason: "incentivised reviews are not allowed" };
  return { ok: true };
}

/** Hours to reply to a review, by rating. */
export function replyDueHours(rating: number | null): number {
  if (rating !== null && rating <= 2) return globalRules.reply_hours_negative;
  return globalRules.reply_hours_other;
}
