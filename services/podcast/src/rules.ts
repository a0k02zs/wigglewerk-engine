import { globalRules, marketRules } from "./market-rules.js";

export interface Grant {
  party_id: string;
  scope: string[];
  markets: string[];
  channels: string[];
  expires_at: string | null;
}

/** Speakers with no active recording release that covers the market and the channel (engine G8). */
export function missingReleases(speakers: string[], grants: Grant[], market: string, channel: string, now = new Date()): string[] {
  return speakers.filter(
    (p) =>
      !grants.some(
        (g) =>
          g.party_id === p &&
          g.scope.includes("recording_release") &&
          (g.markets.includes(market) || g.markets.includes(market.slice(0, 2))) &&
          (g.channels.includes(channel) || g.channels.includes("all")) &&
          (g.expires_at === null || new Date(g.expires_at) > now),
      ),
  );
}

/** Loudness check: integrated loudness in the target window and true peak at or below the ceiling. */
export function audioIssues(a: { lufs: number; true_peak_db: number; minutes: number }, plannedMinutes: number): string[] {
  const out: string[] = [];
  const { target_lufs, lufs_tolerance, true_peak_max_db, length_tolerance_pct } = globalRules;
  if (Math.abs(a.lufs - target_lufs) > lufs_tolerance) out.push(`loudness ${a.lufs} LUFS, target ${target_lufs}`);
  if (a.true_peak_db > true_peak_max_db) out.push(`true peak ${a.true_peak_db} dBTP, max ${true_peak_max_db}`);
  if (Math.abs(a.minutes - plannedMinutes) / plannedMinutes > length_tolerance_pct / 100) out.push(`length ${a.minutes} min, planned ${plannedMinutes}`);
  return out;
}

/** The sponsor disclosure for a market. A read without it does not pass. */
export function sponsorDisclosure(market: string): string {
  return marketRules(market).sponsor_disclosure;
}

export function readHasDisclosure(script: string, market: string): boolean {
  return script.toLowerCase().includes(sponsorDisclosure(market).toLowerCase());
}

/** Clip length limits in seconds per platform. */
export const CLIP_MAX: Record<string, number> = { linkedin: 600, instagram: 90, tiktok: 600, youtube: 60, x: 140 };

const secs = (t: string) => t.split(":").reduce((acc, p) => acc * 60 + Number(p), 0);

export function clipIssues(c: { start: string; end: string; platform: string }): string[] {
  const length = secs(c.end) - secs(c.start);
  if (length <= 0) return ["end is before start"];
  if (length > (CLIP_MAX[c.platform] ?? 60)) return [`${length}s is over ${CLIP_MAX[c.platform]}s for ${c.platform}`];
  return [];
}

/** Next release dates for a cadence, from a first date, skipping the market weekend. */
export function releaseDates(first: string, everyDays: number, count: number, market: string): string[] {
  const weekend = marketRules(market).weekend;
  const names = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const out: string[] = [];
  const d = new Date(`${first}T00:00:00Z`);
  while (out.length < count) {
    const day = new Date(d);
    while (weekend.includes(names[day.getUTCDay()])) day.setUTCDate(day.getUTCDate() + 1);
    out.push(day.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + everyDays);
  }
  return out;
}
