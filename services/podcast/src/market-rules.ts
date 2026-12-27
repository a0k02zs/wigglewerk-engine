import { readFileSync } from "node:fs";
import { dir } from "./paths.js";

export interface GlobalRules {
  target_lufs: number;
  lufs_tolerance: number;
  true_peak_max_db: number;
  length_tolerance_pct: number;
  release_needed_for: string[];
  clip_auto_approve_min_brand_score: number;
}

export interface MarketRules {
  group: string;
  languages: string[];
  weekend: string[];
  sponsor_disclosure: string;
  ad_rules: string;
  regulated_topics: string[];
  music_licence: string;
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
  if (!raw) throw new Error(`No podcast rules for market ${key}`);
  if (seen.includes(key)) throw new Error(`Inheritance loop in podcast rules: ${[...seen, key].join(" -> ")}`);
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
