import { describe, expect, it } from "vitest";
import { competitorTerms, experimentVerdict, keywordFieldWaste, listingIssues, replyRoute, REPLY_LIMIT } from "../src/rules.js";
import { marketRules, marketKeys } from "../src/market-rules.js";

describe("listing limits", () => {
  it("passes a listing inside the Apple limits", () => {
    expect(listingIssues("apple", { title: "Pocket Budget: Money Tracker", subtitle: "Plan bills and savings", keyword_field: "expense,saving,bills" })).toEqual([]);
  });
  it("flags a long Google short description and an Apple-only field on Google", () => {
    const issues = listingIssues("google", { title: "Pocket Budget", short_description: "x".repeat(81), keyword_field: "a,b" });
    expect(issues).toContainEqual({ field: "short_description", length: 81, limit: 80 });
    expect(issues).toContainEqual({ field: "keyword_field", length: 3, limit: 0 });
  });
  it("counts the Apple keyword field in bytes", () => {
    const arabic = "ميزانية,".repeat(8);
    expect(listingIssues("apple", { title: "x", keyword_field: arabic })[0].field).toBe("keyword_field");
  });
  it("has the store reply limits", () => {
    expect(REPLY_LIMIT.google).toBe(350);
  });
});

describe("keyword field", () => {
  it("finds words that the title has, repeats and spaces", () => {
    expect(keywordFieldWaste({ title: "Pocket Budget", subtitle: "Money planner", keyword_field: "budget,savings, bills,savings" })).toEqual(["budget", "space:bills", "savings"]);
  });
  it("finds competitor names in any field", () => {
    expect(competitorTerms({ title: "Budget", full_description: "Better than YNAB" }, ["YNAB", "Mint"])).toEqual(["YNAB"]);
  });
});

describe("reply route", () => {
  it("escalates red risk and asks for approval on negative reviews", () => {
    expect(replyRoute({ rating: 5, risk: "red" }, true, 99)).toBe("escalate");
    expect(replyRoute({ rating: 2, risk: "green" }, true, 99)).toBe("approve");
    expect(replyRoute({ rating: 5, risk: "green" }, true, 90)).toBe("auto");
    expect(replyRoute({ rating: 5, risk: "green" }, false, 90)).toBe("approve");
  });
});

describe("experiment verdict", () => {
  it("continues before the minimum days or installs", () => {
    expect(experimentVerdict({ visitors: 5000, installs: 500 }, { visitors: 5000, installs: 700 }, 3)).toBe("continue");
    expect(experimentVerdict({ visitors: 500, installs: 50 }, { visitors: 500, installs: 70 }, 14)).toBe("continue");
  });
  it("finds a clear winner and no difference", () => {
    expect(experimentVerdict({ visitors: 10000, installs: 1000 }, { visitors: 10000, installs: 1200 }, 14)).toBe("variant_wins");
    expect(experimentVerdict({ visitors: 10000, installs: 1200 }, { visitors: 10000, installs: 1000 }, 14)).toBe("control_wins");
    expect(experimentVerdict({ visitors: 10000, installs: 1000 }, { visitors: 10000, installs: 1010 }, 14)).toBe("no_difference");
  });
});

describe("market rules", () => {
  it("resolves every launch market, GCC inheritance and the EU default", () => {
    for (const m of ["GB", "SG", "US", "CA", "AE", "SA", "DE", "NL"]) expect(marketRules(m).languages.length).toBeGreaterThan(0);
    expect(marketRules("SA").rtl).toBe(true);
    expect(marketRules("NL").group).toBe("EU");
    expect(marketRules("CA-QC").store_locales).toContain("fr-CA");
    expect(marketKeys()).toContain("EU_DEFAULT");
  });
});
