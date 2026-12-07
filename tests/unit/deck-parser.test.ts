import { describe, expect, it } from "vitest";
import { NON_COPY_LINES, parseDeck, readDeckLines, sectionHeadings } from "./support/deck";

// specs/006-site-restructure research.md R14: the parser the copy test relies on.
describe("parseDeck", () => {
  const deck = parseDeck();

  it("finds every page section and its keys", () => {
    expect(Object.keys(deck)).toEqual([
      "home",
      "capital",
      "markets",
      "opportunities",
      "about",
      "shared",
      "forms",
    ]);
    expect(deck.home["hero.headline"]).toBe("Investing in nature is a smart business decision.");
    expect(deck.capital["hero.headline"]).toBe(
      "Own a working herd in Paraguay. We do the work. You share the upside.",
    );
    expect(Object.keys(deck.home).filter((k) => k.startsWith("faq."))).toHaveLength(15);
  });

  it("joins PDF line breaks, keeping a hyphen that ends a line inside a word", () => {
    expect(deck.home["faq.buy[0]"]).toBe(
      "Do you sell to households? No. We work business to business, in container-sized orders.",
    );
    expect(deck.about["ch2.body"]).toContain("his great-granduncle Carlos Pfannl");
  });

  it("never lets a heading or note into the copy", () => {
    const all = Object.values(deck).flatMap((keys) => Object.values(keys));
    for (const line of NON_COPY_LINES) {
      // whole headings only: a heading can be a word inside a sentence
      for (const text of all) expect(text.endsWith(` ${line}`), line).toBe(false);
    }
    expect(deck.home["closing.cta"]).toBe("Button: Request a call → /contact");
    expect(deck.opportunities["roadmap.more"].startsWith("Certified producers")).toBe(true);
  });

  it("stops before the deck's own to-do list", () => {
    expect(deck.forms["legal.pages"]).not.toContain("Still to come");
  });

  it("lists only lines that really are in the deck", () => {
    const lines = new Set(readDeckLines().map((line) => line.trim()));
    for (const line of NON_COPY_LINES) expect(lines.has(line), line).toBe(true);
  });

  it("strips layout notes from section headings", () => {
    expect(sectionHeadings()).toContain("Why you can trust it");
    expect(sectionHeadings()).toContain("Chapter 3 – The Chaco, split in two");
    expect(sectionHeadings()).toContain("Prefer land?");
  });
});
