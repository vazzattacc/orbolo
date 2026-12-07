import { describe, expect, it } from "vitest";
import { REDIRECTS } from "../../src/lib/site/redirects";

// specs/006-site-restructure FR-GEN6-002 and Assumption A-ES.
describe("REDIRECTS", () => {
  it("moves the old content pages permanently", () => {
    expect(REDIRECTS["/invest"]).toEqual({ status: 301, destination: "/capital" });
    expect(REDIRECTS["/land"]).toEqual({ status: 301, destination: "/capital" });
    expect(REDIRECTS["/beef"]).toEqual({ status: 301, destination: "/markets" });
  });

  it("sends the old Spanish pages to their English twins, temporarily", () => {
    expect(REDIRECTS["/es"]).toEqual({ status: 302, destination: "/" });
    for (const [from, to] of [
      ["/es/invest", "/capital"],
      ["/es/land", "/capital"],
      ["/es/beef", "/markets"],
      ["/es/about", "/about"],
      ["/es/contact", "/contact"],
    ]) {
      expect(REDIRECTS[from], from).toEqual({ status: 302, destination: to });
    }
  });

  it("never points at another redirect", () => {
    for (const { destination } of Object.values(REDIRECTS)) {
      expect(REDIRECTS[destination]).toBeUndefined();
    }
  });
});
