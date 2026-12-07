import { describe, expect, it } from "vitest";
import { getAllPageMeta, getPageMeta } from "../../src/lib/pageMeta/page-meta-repository";
import { pageMetaSchema } from "../../src/lib/pageMeta/schema";

// specs/006-site-restructure FR-SEO6-001/002 (the deck's own titles are
// checked in deck-fidelity.test.ts).
describe("getPageMeta", () => {
  it("returns the entry for a known route", async () => {
    const meta = await getPageMeta("/capital");
    expect(meta?.title).toBe("Own a Herd of Cattle in Paraguay · Orbolo");
    expect(meta?.indexable).toBe(true);
  });

  it("returns undefined for an unknown or retired route", async () => {
    expect(await getPageMeta("/does-not-exist")).toBeUndefined();
    expect(await getPageMeta("/invest")).toBeUndefined();
    expect(await getPageMeta("/es")).toBeUndefined();
  });

  it("gives every page a unique title and every indexable page a unique description", async () => {
    const all = await getAllPageMeta();
    expect(new Set(all.map((m) => m.title)).size).toBe(all.length);
    const indexable = all.filter((m) => m.indexable);
    expect(indexable.map((m) => m.route).sort()).toEqual(
      ["/", "/about", "/capital", "/contact", "/markets", "/media", "/opportunities"].sort(),
    );
    const descriptions = indexable.map((m) => m.description);
    expect(descriptions.every(Boolean)).toBe(true);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it("has a 404 entry with a title, no description, not indexable", async () => {
    expect(await getPageMeta("/404")).toEqual({
      id: "notFound",
      route: "/404",
      title: "Page Not Found · Orbolo",
      indexable: false,
    });
  });
});

describe("pageMetaSchema", () => {
  const valid = {
    id: "home",
    route: "/",
    title: "Orbolo",
    description: "A description long enough to pass the minimum length check easily.",
    indexable: true,
  };

  it("accepts a valid entry, with or without a description", () => {
    expect(pageMetaSchema.safeParse(valid).success).toBe(true);
    const noDescription: Partial<typeof valid> = { ...valid };
    delete noDescription.description;
    expect(pageMetaSchema.safeParse(noDescription).success).toBe(true);
  });

  it("rejects a route without a leading slash, a missing title, a too-short or too-long description", () => {
    expect(pageMetaSchema.safeParse({ ...valid, route: "capital" }).success).toBe(false);
    expect(pageMetaSchema.safeParse({ ...valid, title: "" }).success).toBe(false);
    expect(pageMetaSchema.safeParse({ ...valid, description: "Too short." }).success).toBe(false);
    expect(pageMetaSchema.safeParse({ ...valid, description: "x".repeat(221) }).success).toBe(
      false,
    );
  });
});
