import { globalRules, marketRules } from "./market-rules.js";

/** Text grows or shrinks in translation. The budget for the source is the limit divided by the expansion factor. */
export function lengthBudget(maxChars: number, targetLocale: string): number {
  const lang = targetLocale.slice(0, 2);
  const factor = globalRules.expansion[lang] ?? 1.3;
  return Math.floor(maxChars / factor);
}

export function isRtl(locale: string): boolean {
  return globalRules.rtl_languages.includes(locale.slice(0, 2));
}

const PLACEHOLDER = /\{\{[^}]+\}\}|\{[a-z_0-9]+\}|%[sd]|<\/?[a-z][^>]*>|https?:\/\/\S+/gi;

/** Placeholders, tags and links must be the same in the source and the target. */
export function placeholdersIntact(source: string, target: string): boolean {
  const a = (source.match(PLACEHOLDER) ?? []).sort();
  const b = (target.match(PLACEHOLDER) ?? []).sort();
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Glossary terms whose source term is in the source text but whose target term is not in the target text. */
export function glossaryViolations(source: string, target: string, terms: { source: string; target: string }[]): string[] {
  const s = source.toLowerCase();
  const t = target.toLowerCase();
  return terms.filter((g) => s.includes(g.source.toLowerCase()) && !t.includes(g.target.toLowerCase())).map((g) => g.source);
}

/** A person who speaks the language reviews the copy when the rules say so. */
export function needsNativeReview(o: { qa_score: number; content_type: string; market: string }): boolean {
  if (o.qa_score < globalRules.native_review_below) return true;
  if (globalRules.always_native.includes(o.content_type)) return true;
  return marketRules(o.market).native_review_always;
}

/** The languages a market needs, in order. */
export function languagesFor(market: string): string[] {
  return marketRules(market).languages;
}
