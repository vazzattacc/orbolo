import { describe, expect, it } from "vitest";
import { getMarketsPage } from "../../src/lib/markets/markets-repository";
import { isOrderPublished } from "../../src/lib/site/order";

// specs/006-site-restructure FR-ORD-001…003, FR-MKT-002: the order form waits
// for Florian's fields (OQ-006-M3), so the page isn't published and both
// "Request a quote" buttons render nothing.
describe("the order page", () => {
  it("is not published", () => {
    expect(isOrderPublished()).toBe(false);
  });

  it("is what both Request a quote buttons point at", async () => {
    const markets = await getMarketsPage();
    expect(markets.hero.cta).toEqual({ kind: "order", label: "Request a quote" });
    expect(markets.closing.cta).toEqual({ kind: "order", label: "Request a quote" });
  });
});
