import { describe, expect, it } from "vitest";
import { counterText, countsUrl, parseCounts } from "../../src/lib/projects/counter";

// specs/006-site-restructure FR-OPP-004, US4 AS2/AS3, SC-005
const TEXT = { first: "Be one of the first.", count: "{n} people are in." };

describe("counterText", () => {
  it("shows the count from the threshold up, and only then", () => {
    expect(counterText(9, 10, TEXT)).toBe("Be one of the first.");
    expect(counterText(10, 10, TEXT)).toBe("10 people are in.");
    expect(counterText(137, 10, TEXT)).toBe("137 people are in.");
    expect(counterText(0, 10, TEXT)).toBe("Be one of the first.");
  });

  it("falls back whenever the count is unknown or not a whole number", () => {
    expect(counterText(undefined, 10, TEXT)).toBe("Be one of the first.");
    expect(counterText(10.5, 10, TEXT)).toBe("Be one of the first.");
    expect(counterText(Number.NaN, 10, TEXT)).toBe("Be one of the first.");
  });
});

describe("parseCounts", () => {
  it("keeps whole, non-negative counts and drops the rest", () => {
    expect(
      parseCounts({ counts: { buffalo: 12, education: 3, bees: -1, forest: "9", amazon: 2.5 } }),
    ).toEqual({
      buffalo: 12,
      education: 3,
    });
  });

  it("returns nothing for a malformed answer", () => {
    expect(parseCounts(null)).toEqual({});
    expect(parseCounts({})).toEqual({});
    expect(parseCounts({ counts: "lots" })).toEqual({});
  });
});

describe("countsUrl", () => {
  it("adds /counts to the endpoint", () => {
    expect(countsUrl("https://api.orbolo.com/forms")).toBe("https://api.orbolo.com/forms/counts");
    expect(countsUrl("https://api.orbolo.com/forms/")).toBe("https://api.orbolo.com/forms/counts");
  });
});
