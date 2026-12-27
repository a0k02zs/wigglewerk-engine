import { globalRules } from "./market-rules.js";

export type Marketplace = "amazon" | "walmart" | "noon" | "lazada" | "shopee" | "bol" | "zalando" | "tesco" | "target";

/** Field limits in characters. Planning values: each marketplace can set a lower limit per category. */
export const LIMITS: Record<Marketplace, { title: number; bullet: number; bullets: number; backend_bytes: number | null }> = {
  amazon: { title: 200, bullet: 500, bullets: 5, backend_bytes: 249 },
  walmart: { title: 150, bullet: 500, bullets: 10, backend_bytes: null },
  noon: { title: 200, bullet: 250, bullets: 5, backend_bytes: null },
  lazada: { title: 255, bullet: 500, bullets: 8, backend_bytes: null },
  shopee: { title: 120, bullet: 500, bullets: 8, backend_bytes: null },
  bol: { title: 150, bullet: 500, bullets: 5, backend_bytes: null },
  zalando: { title: 100, bullet: 300, bullets: 6, backend_bytes: null },
  tesco: { title: 150, bullet: 300, bullets: 5, backend_bytes: null },
  target: { title: 150, bullet: 500, bullets: 5, backend_bytes: null },
};

export interface ProductPage {
  title: string;
  bullets: string[];
  backend_terms?: string;
}

export function listingIssues(m: Marketplace, page: ProductPage): string[] {
  const l = LIMITS[m];
  const out: string[] = [];
  if ([...page.title].length > l.title) out.push(`title over ${l.title}`);
  if (page.bullets.length > l.bullets) out.push(`more than ${l.bullets} bullets`);
  page.bullets.forEach((b, i) => {
    if ([...b].length > l.bullet) out.push(`bullet ${i + 1} over ${l.bullet}`);
  });
  if (l.backend_bytes !== null && Buffer.byteLength(page.backend_terms ?? "", "utf8") > l.backend_bytes) out.push(`backend terms over ${l.backend_bytes} bytes`);
  if (/\b(best ?seller|#1|number one|sale|free shipping)\b/i.test(page.title)) out.push("promotional words in title");
  return out;
}

/** ACOS = ad spend / ad sales. Infinity when there are no sales. */
export const acos = (spend: number, sales: number) => (sales > 0 ? spend / sales : spend > 0 ? Infinity : 0);

/**
 * The next bid for a keyword. Move toward the target ACOS, by at most max_auto_change_pct of the bid.
 * Below the minimum clicks the bid stays.
 */
export function nextBid(bid: number, clicks: number, spend: number, sales: number, targetAcos: number): number {
  if (clicks < globalRules.min_clicks_before_judging) return bid;
  const cap = globalRules.max_auto_change_pct / 100;
  const a = acos(spend, sales);
  const ratio = a === Infinity ? 1 - cap : a === 0 ? 1 + cap : targetAcos / a;
  const step = Math.min(1 + cap, Math.max(1 - cap, ratio));
  return Math.max(globalRules.min_bid, Math.round(bid * step * 100) / 100);
}

/** G7: pause when CPA is at least cpa_pause_pct above target on each of the last cpa_pause_days days. */
export function shouldPause(dailyCpa: (number | null)[], targetCpa: number): boolean {
  const days = dailyCpa.slice(-globalRules.cpa_pause_days);
  if (days.length < globalRules.cpa_pause_days) return false;
  return days.every((c) => c === null || c >= targetCpa * (1 + globalRules.cpa_pause_pct / 100));
}

export interface SearchTerm {
  term: string;
  clicks: number;
  orders: number;
  spend: number;
  sales: number;
}

/** Terms to add as exact match and terms to block, from the search term report. The brand is never a negative. */
export function harvest(terms: SearchTerm[], targetAcos: number, brand: string): { exact: string[]; negative: string[] } {
  const exact: string[] = [];
  const negative: string[] = [];
  for (const t of terms) {
    if (t.orders >= globalRules.harvest_min_orders && acos(t.spend, t.sales) <= targetAcos) exact.push(t.term);
    else if (t.orders === 0 && t.clicks >= globalRules.negative_min_clicks && !t.term.toLowerCase().includes(brand.toLowerCase())) negative.push(t.term);
  }
  return { exact, negative };
}

/** True when a moves list stays inside the spend policy: no budget raise and no bid move above the cap. */
export function withinPolicy(moves: { action: string; from: number | null; to: number | null }[]): boolean {
  const cap = globalRules.max_auto_change_pct / 100;
  return moves.every((m) => {
    if (m.action === "pause") return true;
    if (m.action === "budget_change") return m.from !== null && m.to !== null && m.to <= m.from;
    if (m.from === null || m.to === null || m.from === 0) return false;
    return Math.abs(m.to - m.from) / m.from <= cap + 1e-9;
  });
}
