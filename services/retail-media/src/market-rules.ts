import { readFileSync } from "node:fs";
import { dir } from "./paths.js";

export interface GlobalRules {
  max_auto_change_pct: number;
  min_clicks_before_judging: number;
  cpa_pause_pct: number;
  cpa_pause_days: number;
  harvest_min_orders: number;
  negative_min_clicks: number;
  min_bid: number;
  budget_split: number[];
}

export interface MarketRules {
  group: string;
  languages: string[];
  marketplaces: string[];
  currency: string;
  competitor_terms_allowed: boolean;
  price_claims_rule: string;
  vat_inclusive_prices: boolean;
  subdivisions?: Record<string, Partial<MarketRules>>;
  [key: string]: unknown;
}

interface RawMarket extends Partial<MarketRules> {
  inherits?: string;
}

const data = JSON.parse(readFileSync(dir("config", "market-rules.json"), "utf8")) as {
  global: GlobalRules;
  markets: Record<string, RawMarket>;
};

export const globalRules: GlobalRules = data.global;

const EU = new Set(["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"]);

function resolve(key: string, seen: string[] = []): MarketRules {
  const raw = data.markets[key];
  if (!raw) throw new Error(`No retail_media rules for market ${key}`);
  if (seen.includes(key)) throw new Error(`Inheritance loop in retail_media rules: ${[...seen, key].join(" -> ")}`);
  const { inherits, ...own } = raw;
  const base = inherits ? resolve(inherits, [...seen, key]) : {};
  return { ...base, ...own } as MarketRules;
}

/** Rules for an engine market code: an ISO country (GB, AE, NL) or a subdivision (CA-QC). */
export function marketRules(market: string): MarketRules {
  const country = market.slice(0, 2);
  const key = data.markets[country] ? country : EU.has(country) ? "EU_DEFAULT" : country;
  const rules = resolve(key);
  const sub = market.length > 2 ? rules.subdivisions?.[market] : undefined;
  return sub ? { ...rules, ...sub } : rules;
}

/** Every market key in the config, for tests and the Command Centre. */
export const marketKeys = (): string[] => Object.keys(data.markets);
