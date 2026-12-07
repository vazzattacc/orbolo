import { describe, expect, it } from "vitest";
import { timeZoneList, withZone } from "../../src/lib/forms/time-zones";

// specs/006-site-restructure FR-CON-004, research.md R10
describe("timeZoneList", () => {
  const list = timeZoneList();

  it("holds the runtime's IANA names plus UTC, sorted, without duplicates", () => {
    expect(list).toContain("UTC");
    expect(list).toContain("America/Asuncion");
    expect(list).toContain("Europe/Vienna");
    expect([...list].sort()).toEqual(list);
    expect(new Set(list).size).toBe(list.length);
  });

  it("adds a detected zone the list lacks, and leaves a known one alone", () => {
    const added = withZone(["America/Asuncion", "UTC"], "Asia/Kolkata");
    expect(added).toEqual(["America/Asuncion", "Asia/Kolkata", "UTC"]);
    expect(withZone(["UTC"], "UTC")).toEqual(["UTC"]);
  });
});
