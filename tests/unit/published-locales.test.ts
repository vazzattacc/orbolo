import { describe, expect, it } from "vitest";
import { getPublishedLocales, staticPathsFor } from "../../src/lib/site/published-locales";

// specs/006-site-restructure FR-GEN6-006: a Spanish page is built only when
// both its "-es" content entry and its "/es…" pageMeta entry exist. Neither
// exists yet for any page.
describe("getPublishedLocales", () => {
  it("publishes every page in English only for now", async () => {
    for (const route of [
      "/",
      "/capital",
      "/markets",
      "/opportunities",
      "/about",
      "/contact",
      "/media",
    ]) {
      expect(await getPublishedLocales(route), route).toEqual(["en"]);
    }
  });

  it("treats English-only pages as English-only", async () => {
    expect(await getPublishedLocales("/privacy")).toEqual(["en"]);
  });

  it("builds only the root path for each page", async () => {
    expect(await staticPathsFor("/capital")).toEqual([{ params: { lang: undefined } }]);
  });
});
