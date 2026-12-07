import { describe, expect, it } from "vitest";
import { interestOnOpen, isInterest } from "../../src/lib/forms/preselection";

// specs/006-site-restructure FR-CON-006, data-model.md §5, spec Edge Cases
describe("interestOnOpen", () => {
  it("sets the opener's interest until the visitor has chosen", () => {
    expect(interestOnOpen(false, undefined, "remote-rancher")).toBe("remote-rancher");
    // Capital, then the menu button: nothing selected
    expect(interestOnOpen(false, "remote-rancher", undefined)).toBeUndefined();
    expect(interestOnOpen(false, "remote-rancher", "partnering")).toBe("partnering");
  });

  it("never changes the visitor's own choice", () => {
    expect(interestOnOpen(true, "press", "remote-rancher")).toBe("press");
    expect(interestOnOpen(true, "press", undefined)).toBe("press");
  });

  it("ignores anything that is not an interest code", () => {
    expect(interestOnOpen(false, undefined, "beef")).toBeUndefined();
    expect(isInterest("introducing")).toBe(true);
    expect(isInterest("")).toBe(false);
    expect(isInterest(null)).toBe(false);
  });
});
