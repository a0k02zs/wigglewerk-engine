import { readFileSync } from "node:fs";
import { dir } from "./paths.js";

export interface GlobalRules {
  experiment_min_days: number;
  experiment_min_installs_per_arm: number;
  auto_reply_min_brand_score: number;
  review_reply_sla_hours: number;
  max_listing_submissions_per_month: number;
  competitor_names_in_listing: boolean;
  people_in_screens_need_rights: boolean;
}

export interface MarketRules {
  group: string;
  languages: string[];
  store_locales: string[];
  rtl: boolean;
  age_rating_note: string;
  tone: string;
  required_disclosures: string[];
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
  if (!raw) throw new Error(`No aso rules for market ${key}`);
  if (seen.includes(key)) throw new Error(`Inheritance loop in aso rules: ${[...seen, key].join(" -> ")}`);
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
