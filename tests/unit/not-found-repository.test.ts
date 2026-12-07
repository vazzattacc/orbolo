import { describe, expect, it } from "vitest";
import { getNotFoundContent } from "../../src/lib/notFound/not-found-repository";
import { notFoundContentSchema } from "../../src/lib/notFound/schema";

// specs/006-site-restructure FR-404-6-001 (deck wording in deck-fidelity.test.ts)
describe("getNotFoundContent", () => {
  it("returns the 404 copy with every field populated", async () => {
    const content = await getNotFoundContent();
    expect(content.headline).toBe("This one wandered off the pasture.");
    expect(content.cta.label).toBe("Back to home");
    expect(content.photo.name).toBe("orbolo-walk");
  });
});

describe("notFoundContentSchema", () => {
  const valid = {
    id: "notFound",
    headline: "x",
    body: "x",
    cta: { label: "x" },
    photo: { name: "orbolo-walk", alt: "" },
  };

  it("accepts a valid entry", () => {
    expect(notFoundContentSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects an empty headline or another id", () => {
    expect(notFoundContentSchema.safeParse({ ...valid, headline: "" }).success).toBe(false);
    expect(notFoundContentSchema.safeParse({ ...valid, id: "somethingElse" }).success).toBe(false);
  });
});
