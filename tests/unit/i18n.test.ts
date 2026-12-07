import { describe, expect, it } from "vitest";
import { getLocale, localizePath, localizedId, stripLocale } from "../../src/i18n";

const u = (path: string) => new URL(path, "https://orbolo.com");

// Locale helpers. Which pages exist in Spanish: published-locales.test.ts.
describe("locale helpers", () => {
  it("reads the locale from the URL; English stays at the root", () => {
    expect(getLocale(u("/"))).toBe("en");
    expect(getLocale(u("/capital/"))).toBe("en");
    expect(getLocale(u("/es"))).toBe("es");
    expect(getLocale(u("/es/markets/"))).toBe("es");
    expect(getLocale(u("/estancia"))).toBe("en");
  });

  it("strips and adds the /es prefix without touching anchors or external links", () => {
    expect(stripLocale("/es/capital/")).toBe("/capital");
    expect(stripLocale("/es")).toBe("/");
    expect(localizePath("/capital", "es")).toBe("/es/capital");
    expect(localizePath("/", "es")).toBe("/es");
    expect(localizePath("/es/markets", "en")).toBe("/markets");
    expect(localizePath("#projects", "es")).toBe("#projects");
    expect(localizePath("https://example.com", "es")).toBe("https://example.com");
  });

  it("keeps an in-page anchor on a localized route", () => {
    expect(localizePath("/capital#prefer-land", "es")).toBe("/es/capital#prefer-land");
    expect(localizePath("/opportunities#project-education", "en")).toBe(
      "/opportunities#project-education",
    );
  });

  it("names Spanish content entries with -es", () => {
    expect(localizedId("capital", "es")).toBe("capital-es");
    expect(localizedId("capital", "en")).toBe("capital");
  });
});
