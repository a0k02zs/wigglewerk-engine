import { describe, expect, it } from "vitest";
import { alertLevel, fakeReviewScore, napMismatches, replyDueHours, reviewAskAllowed } from "../src/rules.js";

describe("alert level", () => {
  const baseline = { mentions_per_day: 40, negative_share: 0.1 };
  it("stays green on a normal day and on a very quiet day", () => {
    expect(alertLevel({ mentions: 42, negative: 5 }, baseline)).toBe("green");
    expect(alertLevel({ mentions: 3, negative: 3 }, baseline)).toBe("green");
  });
  it("goes amber at 2x and red at 4x the normal negative count", () => {
    expect(alertLevel({ mentions: 60, negative: 9 }, baseline)).toBe("amber");
    expect(alertLevel({ mentions: 90, negative: 20 }, baseline)).toBe("red");
  });
});

describe("fake review score", () => {
  const honest = { account_age_days: 400, reviews_by_author: 12, verified_purchase: true, duplicate_text: false, same_day_burst: 0, mentions_other_business: false };
  it("gives an honest review 0", () => expect(fakeReviewScore(honest)).toBe(0));
  it("scores a burst of copied reviews from new accounts high", () => {
    expect(fakeReviewScore({ ...honest, account_age_days: 1, reviews_by_author: 1, duplicate_text: true, same_day_burst: 8 })).toBeGreaterThanOrEqual(60);
  });
});

describe("NAP", () => {
  const truth = { name: "Acme Dental", address: "1 High St, London", phone: "+44 20 7946 0000", website: "https://acme.example" };
  it("ignores format differences and finds a wrong phone", () => {
    expect(napMismatches(truth, { name: "ACME dental", phone: "020 7946 0000" })).toEqual([]);
    expect(napMismatches(truth, { phone: "020 7946 1111", address: "2 High St, London" })).toEqual(["address", "phone"]);
  });
});

describe("review asks and reply times", () => {
  it("blocks gating everywhere and incentives where they are banned", () => {
    expect(reviewAskAllowed("GB", { incentive: false, only_happy_customers: true }).ok).toBe(false);
    expect(reviewAskAllowed("US", { incentive: true, only_happy_customers: false }).ok).toBe(false);
    expect(reviewAskAllowed("DE", { incentive: false, only_happy_customers: false }).ok).toBe(true);
  });
  it("replies to a 1 star review faster", () => {
    expect(replyDueHours(1)).toBeLessThan(replyDueHours(5));
  });
});
