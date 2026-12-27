import { describe, expect, it } from "vitest";
import { acos, harvest, listingIssues, nextBid, shouldPause, withinPolicy } from "../src/rules.js";
import { marketRules } from "../src/market-rules.js";

describe("listing limits", () => {
  it("passes a clean Amazon page and flags promo words and long bullets", () => {
    expect(listingIssues("amazon", { title: "Acme Trail Shoe, Waterproof, Size 9", bullets: ["Dry feet: waterproof membrane"] })).toEqual([]);
    const bad = listingIssues("shopee", { title: "Best Seller trail shoe", bullets: ["x".repeat(501)] });
    expect(bad).toContain("promotional words in title");
    expect(bad).toContain("bullet 1 over 500");
  });
});

describe("bids", () => {
  it("computes ACOS", () => {
    expect(acos(20, 100)).toBe(0.2);
    expect(acos(5, 0)).toBe(Infinity);
  });
  it("keeps the bid below the minimum clicks and caps each move at 20%", () => {
    expect(nextBid(1, 5, 10, 0, 0.25)).toBe(1);
    expect(nextBid(1, 50, 50, 100, 0.25)).toBe(0.8);
    expect(nextBid(1, 50, 10, 100, 0.25)).toBe(1.2);
    expect(nextBid(1, 50, 20, 0, 0.25)).toBe(0.8);
  });
  it("pauses only after 3 bad days (G7)", () => {
    expect(shouldPause([30, 31, 32], 20)).toBe(true);
    expect(shouldPause([30, 25, 32], 20)).toBe(false);
    expect(shouldPause([30, 31], 20)).toBe(false);
  });
  it("checks the spend policy", () => {
    expect(withinPolicy([{ action: "lower_bid", from: 1, to: 0.85 }, { action: "pause", from: null, to: null }])).toBe(true);
    expect(withinPolicy([{ action: "raise_bid", from: 1, to: 1.3 }])).toBe(false);
    expect(withinPolicy([{ action: "budget_change", from: 50, to: 60 }])).toBe(false);
  });
});

describe("harvest", () => {
  it("adds converting terms and blocks wasted terms but never the brand", () => {
    const r = harvest([
      { term: "trail shoe waterproof", clicks: 40, orders: 4, spend: 20, sales: 120 },
      { term: "free shoes", clicks: 25, orders: 0, spend: 12, sales: 0 },
      { term: "acme sandals", clicks: 30, orders: 0, spend: 14, sales: 0 },
    ], 0.3, "Acme");
    expect(r).toEqual({ exact: ["trail shoe waterproof"], negative: ["free shoes"] });
  });
});

describe("market rules", () => {
  it("resolves the marketplaces per market", () => {
    expect(marketRules("AE").marketplaces).toContain("noon");
    expect(marketRules("SG").marketplaces).toContain("shopee");
    expect(marketRules("DE").marketplaces).toContain("amazon");
    expect(marketRules("NL").marketplaces).toContain("bol");
    expect(marketRules("US").competitor_terms_allowed).toBe(true);
  });
});
