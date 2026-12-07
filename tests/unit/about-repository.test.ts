import { describe, expect, it } from "vitest";
import { getAboutPage } from "../../src/lib/about/about-repository";
import { aboutPageSchema } from "../../src/lib/about/schema";

// specs/006-site-restructure FR-ABOUT-001…005
describe("getAboutPage", () => {
  it("returns the four chapters, the quote and the cycle", async () => {
    const page = await getAboutPage();
    expect([page.ch1, page.ch2, page.ch3, page.ch4].map((c) => c.heading)).toEqual([
      "Chapter 1 – How it began",
      "Chapter 2 – The founder",
      "Chapter 3 – The Chaco, split in two",
      "Chapter 4 – What we’re building now",
    ]);
    expect(page.ch2.quote.attribution).toBe("– Florian Senger-Weiss");
    expect(page.pillars.parts.map((p) => p.label)).toEqual([
      "Capital",
      "Production",
      "Markets",
      "Education",
    ]);
  });

  it("requires exactly four cycle parts and six glossary terms", async () => {
    const page = await getAboutPage();
    const three = { ...page, pillars: { ...page.pillars, parts: page.pillars.parts.slice(1) } };
    expect(aboutPageSchema.safeParse(three).success).toBe(false);
    const five = { ...page, glossary: { ...page.glossary, items: page.glossary.items.slice(1) } };
    expect(aboutPageSchema.safeParse(five).success).toBe(false);
  });
});
