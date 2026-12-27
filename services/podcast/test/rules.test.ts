import { describe, expect, it } from "vitest";
import { audioIssues, clipIssues, missingReleases, readHasDisclosure, releaseDates, sponsorDisclosure } from "../src/rules.js";

const grant = { party_id: "p_guest", scope: ["recording_release"], markets: ["GB"], channels: ["podcast", "social_post"], expires_at: null };

describe("recording releases (G8)", () => {
  it("finds speakers with no release for the market and channel", () => {
    expect(missingReleases(["p_guest", "p_host"], [grant], "GB", "podcast")).toEqual(["p_host"]);
    expect(missingReleases(["p_guest"], [grant], "AE", "podcast")).toEqual(["p_guest"]);
    expect(missingReleases(["p_guest"], [{ ...grant, expires_at: "2020-01-01T00:00:00Z" }], "GB", "podcast")).toEqual(["p_guest"]);
  });
});

describe("audio", () => {
  it("passes a mastered episode and flags loud audio and peaks", () => {
    expect(audioIssues({ lufs: -16.4, true_peak_db: -1.2, minutes: 31 }, 30)).toEqual([]);
    expect(audioIssues({ lufs: -12, true_peak_db: 0.2, minutes: 30 }, 30)).toHaveLength(2);
  });
});

describe("disclosure and clips", () => {
  it("needs the market disclosure in every ad read", () => {
    expect(sponsorDisclosure("US")).toMatch(/sponsored/i);
    expect(readHasDisclosure("This episode is sponsored by Acme. Acme makes boots.", "GB")).toBe(true);
    expect(readHasDisclosure("Acme makes boots.", "GB")).toBe(false);
  });
  it("checks clip length per platform", () => {
    expect(clipIssues({ start: "12:00", end: "12:45", platform: "instagram" })).toEqual([]);
    expect(clipIssues({ start: "12:00", end: "13:30", platform: "youtube" })[0]).toMatch(/over 60s/);
    expect(clipIssues({ start: "12:00", end: "11:00", platform: "x" })).toEqual(["end is before start"]);
  });
});

describe("release dates", () => {
  it("moves a release off the weekend of the market", () => {
    // 2027-01-02 and 2027-01-16 are Saturdays, so both move to the Monday after.
    expect(releaseDates("2027-01-02", 14, 2, "GB")).toEqual(["2027-01-04", "2027-01-18"]);
    expect(releaseDates("2027-01-05", 7, 3, "GB")).toEqual(["2027-01-05", "2027-01-12", "2027-01-19"]);
  });
});
