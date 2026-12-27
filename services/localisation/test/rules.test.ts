import { describe, expect, it } from "vitest";
import { glossaryViolations, isRtl, languagesFor, lengthBudget, needsNativeReview, placeholdersIntact } from "../src/rules.js";

describe("length and direction", () => {
  it("leaves room for German growth", () => {
    expect(lengthBudget(30, "de-DE")).toBeLessThan(30);
    expect(lengthBudget(30, "en-US")).toBe(30);
  });
  it("knows Arabic is right to left", () => {
    expect(isRtl("ar-AE")).toBe(true);
    expect(isRtl("fr-FR")).toBe(false);
  });
});

describe("placeholders and glossary", () => {
  it("finds a broken placeholder", () => {
    expect(placeholdersIntact("Hi {first_name}, see https://a.example", "Hallo {first_name}, siehe https://a.example")).toBe(true);
    expect(placeholdersIntact("Hi {first_name}", "Hallo {vorname}")).toBe(false);
  });
  it("finds a missed glossary term", () => {
    const terms = [{ source: "Smart Close", target: "Smart Close" }, { source: "invoice", target: "Rechnung" }];
    expect(glossaryViolations("Send the invoice with Smart Close", "Senden Sie die Faktura mit Smart Close", terms)).toEqual(["invoice"]);
  });
});

describe("native review and languages", () => {
  it("sends legal copy and the Gulf to a native editor", () => {
    expect(needsNativeReview({ qa_score: 97, content_type: "email", market: "GB" })).toBe(false);
    expect(needsNativeReview({ qa_score: 97, content_type: "legal", market: "GB" })).toBe(true);
    expect(needsNativeReview({ qa_score: 97, content_type: "email", market: "SA" })).toBe(true);
    expect(needsNativeReview({ qa_score: 80, content_type: "email", market: "DE" })).toBe(true);
  });
  it("gives Canada English and French, and Quebec French first", () => {
    expect(languagesFor("CA")).toEqual(["en-CA", "fr-CA"]);
    expect(languagesFor("CA-QC")[0]).toBe("fr-CA");
  });
});
