import { readFileSync } from "node:fs";

/**
 * Reads the copy deck (specs/006-site-restructure/references/
 * orbolo-website-copy-2026-11-22.md) into key → text, per deck section
 * (research.md R14). The deck's own lines that are not copy (page titles,
 * section headings with their layout notes, page notes) are listed below;
 * everything else after a content key belongs to that key. PDF line breaks
 * are joined with a space, except after a hyphen that ends a line in the
 * middle of a word ("great-" + "granduncle").
 */
const DECK_PATH = new URL(
  "../../../specs/006-site-restructure/references/orbolo-website-copy-2026-11-22.md",
  import.meta.url,
);

/** Deck lines that are not copy, exactly as they appear (trimmed). */
export const NON_COPY_LINES: readonly string[] = [
  "1. Home (/)",
  "SEO",
  "Hero (full-width photo)",
  "Story (one section, photos between the paragraphs)",
  "Capital and nature (one paragraph plus an icon strip)",
  "Your part in it (three large photo cards)",
  "Come and see it (photos, Chaco map, El Tapir logo)",
  "Partner band (moving logos)",
  "Closing",
  "FAQ (accordion in four groups, with FAQ schema)",
  "About Orbolo",
  "Investing",
  "Market access",
  "Visiting",
  "2. Capital (/capital)",
  "Redirects from /invest and /land.",
  "Hero (full-width photo of the herd under native trees)",
  "The problem (one short paragraph, dark background)",
  "The offer: Remote Rancher, round two (stacked offer box)",
  "Why you can trust it (proof strip with photos)",
  "Our no-pressure promise",
  "Prefer land? (small block)",
  "What could go wrong (three cards)",
  "Why now",
  "3. Markets (/markets)",
  "Business to business only. Redirects from /beef.",
  "Hero (photo: cattle on grass, then boxed product)",
  "What we supply (five photo tiles)",
  "Already possible (one paragraph)",
  "Why buy through us (one paragraph with a photo of the team)",
  "How ordering works (timeline graphic, four steps)",
  "4. Opportunities (/opportunities)",
  "Hero",
  "How it works (three steps in one line)",
  "The projects (five cards: photo, one line, button)",
  "What early supporters get (stacked box)",
  "Why it’s more than an idea (one paragraph with a photo)",
  "Gatherings (photo of Villa Weiss)",
  "Bring something (four short lines)",
  "5. About us (/about)",
  "A long, photo-led scroll in chapters, one idea per screen.",
  "Hero (full-width photo: sunrise over the Chaco)",
  "Chapter 1 – How it began",
  "Chapter 2 – The founder (portrait photo)",
  "Chapter 3 – The Chaco, split in two (photo: forest edge meeting pasture)",
  "Chapter 4 – What we’re building now (photo: team and cattle)",
  "How it fits together (picture: a cycle from Capital to Production to Markets and",
  "back to Capital, with Education at the heart)",
  "About · the four-part cycle, each part a link",
  "How we work (one short paragraph)",
  "Team (photo grid with one line each)",
  "Who we work with (logo row with one paragraph)",
  "Words we use (folded glossary)",
  "6. Request a call, footer, media kit, 404",
  "Request a call (/contact, also opens as a panel from every button)",
  "Footer",
  "Media kit (/media)",
  "404",
  "7. Forms and small text",
  "SEO for the smaller pages",
  "Where each button goes",
  "“I’m in” (small panel on each project card)",
  "Apply for a seat (gatherings form)",
  "Idea box",
  "Newsletter",
  "Under every form",
  "Legal pages and Spanish",
];

const NON_COPY = new Set(NON_COPY_LINES);
const SECTIONS: Record<string, DeckSection> = {
  "1": "home",
  "2": "capital",
  "3": "markets",
  "4": "opportunities",
  "5": "about",
  "6": "shared",
  "7": "forms",
};

export type DeckSection =
  "home" | "capital" | "markets" | "opportunities" | "about" | "shared" | "forms";
export type Deck = Record<DeckSection, Record<string, string>>;

const KEY_LINE = /^ ([a-zA-Z]\w*(?:[./]\w+|\[\d\])*)(?: (.*))?$/;
const PAGE_LINE = /^(\d)\. /;

function join(lines: string[]): string {
  return lines.reduce((out, line) => {
    if (!out) return line;
    if (out.endsWith("-") && /^[a-z]/.test(line)) return out + line;
    return `${out} ${line}`;
  }, "");
}

export function readDeckLines(): string[] {
  return readFileSync(DECK_PATH, "utf-8").split("\n");
}

export function parseDeck(): Deck {
  const lines = readDeckLines();
  const start = lines.findIndex((line) => line.startsWith("Menu:"));
  const raw: Partial<Record<DeckSection, Record<string, string[]>>> = {};
  let section: DeckSection | undefined;
  let current: string[] | undefined;

  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim();
    if (trimmed === "Still to come") break;
    const page = PAGE_LINE.exec(line);
    if (page && NON_COPY.has(trimmed)) {
      section = SECTIONS[page[1]];
      current = undefined;
      continue;
    }
    const key = line.startsWith("  ") ? null : KEY_LINE.exec(line);
    if (key && section) {
      const rest = (key[2] ?? "").trim();
      current = [];
      (raw[section] ??= {})[key[1]] = current;
      // a note in brackets on the key line is layout, not copy
      if (rest && !/^\(.*\)$/.test(rest)) current.push(rest);
      continue;
    }
    if (!trimmed || NON_COPY.has(trimmed) || !current) continue;
    current.push(trimmed);
  }

  return Object.fromEntries(
    Object.entries(raw).map(([name, keys]) => [
      name,
      Object.fromEntries(Object.entries(keys).map(([key, value]) => [key, join(value)])),
    ]),
  ) as Deck;
}

/** The section names (without their layout notes) that head the deck's sections. */
export function sectionHeadings(): string[] {
  return NON_COPY_LINES.filter((line) => !PAGE_LINE.test(line)).map((line) =>
    line.replace(/ \([^)]*\)?$/, "").trim(),
  );
}

/** The menu line: "Menu: Capital · Markets · … · [Request a call] · ES". */
export function deckMenu(): string {
  return readDeckLines()
    .find((line) => line.startsWith("Menu:"))!
    .slice("Menu: ".length);
}
