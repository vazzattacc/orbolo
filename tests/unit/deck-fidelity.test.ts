import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AboutPage } from "../../src/lib/about/schema";
import type { CapitalPage } from "../../src/lib/capital/schema";
import type { ContactPage } from "../../src/lib/contact/schema";
import type { ChoiceCardEntry } from "../../src/lib/choices/schema";
import type { FaqItem } from "../../src/lib/faq/schema";
import type { Forms } from "../../src/lib/forms/schema";
import type { HomePage } from "../../src/lib/home/schema";
import type { MarketsPage } from "../../src/lib/markets/schema";
import type { MediaPage } from "../../src/lib/media/schema";
import type { NotFoundContent } from "../../src/lib/notFound/schema";
import type { OpportunitiesPage } from "../../src/lib/opportunities/schema";
import type { PageMeta } from "../../src/lib/pageMeta/schema";
import type { Partner } from "../../src/lib/partners/schema";
import type { Project } from "../../src/lib/projects/schema";
import type { Action } from "../../src/lib/shared/schemas";
import type { Site } from "../../src/lib/site/schema";
import type { TeamMember } from "../../src/lib/team/schema";
import { deckMenu, parseDeck, readDeckLines, sectionHeadings } from "./support/deck";

/**
 * specs/006-site-restructure FR-GEN6-004, FR-GEN6-008, FR-TEST6-003, SC-001:
 * every string the copy deck provides equals the content JSON, character for
 * character. Keys the site splits into several fields are joined back the
 * way the deck writes them. The deck's notes ("Button:", "→ /route",
 * "[TO COME: …]") are not copy and are removed first.
 *
 * One approved exception: field 5 of `contact.fields` is titled "How you’d
 * like to talk" on the site, not the deck's "Video, phone or WhatsApp"
 * (Vaz, 2026-11-25, FR-CON-002), so that part is taken from the deck as is. `routing`, `legal.pages` and `roadmap.button` are
 * instructions, not copy; the strings they quote are checked instead.
 */
const deck = parseDeck();

/** A collection's JSON file as written; its shape is checked by the schema tests. */
function read<T>(name: string): T[] {
  const url = new URL(`../../src/content/${name}/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, "utf-8")) as T[];
}
function entry<T extends { id: string }>(name: string): T {
  const found = read<T>(name).find((e) => e.id === name);
  if (!found) throw new Error(`no '${name}' entry in src/content/${name}`);
  return found;
}

const home = entry<HomePage>("home");
const capital = entry<CapitalPage>("capital");
const markets = entry<MarketsPage>("markets");
const opportunities = entry<OpportunitiesPage>("opportunities");
const about = entry<AboutPage>("about");
const media = entry<MediaPage>("media");
const notFound = entry<NotFoundContent>("notFound");
const site = entry<Site>("site");
const contact = entry<ContactPage>("contact");
const FIELD_5_IN_DECK = "Video, phone or WhatsApp";
const forms = entry<Forms>("forms");
const pageMeta = read<PageMeta>("pageMeta");

/** Removes the deck's notes from a value: button prefixes, routes, to-come notes. */
function copyOnly(text: string): string {
  return text
    .replace(/\s*\[TO COME[^\]]*\]/g, "")
    .replace(/^(Button|Link): /, "")
    .replace(/ · Link: /g, " · ")
    .replace(/ → \/\S*/g, "")
    .replace(/ → order form/g, "")
    .replace(/ \(investor preselected\)/g, "")
    .trim();
}

const join = (items: string[]) => items.join(" · ");
const numbered = (items: string[]) => items.map((item, i) => `${i + 1}. ${item}`).join(" ");
const dashed = (pairs: Array<[string, string]>) => join(pairs.map(([a, b]) => `${a} – ${b}`));
const label = (action: Action) =>
  action.kind === "link" && action.arrow ? `${action.label} ${action.arrow}` : action.label;

type Expectation = [section: keyof typeof deck, key: string, actual: string];

const EXPECTATIONS: Expectation[] = [
  // ---------- Home (deck §1)
  ["home", "hero.headline", home.hero.headline],
  ["home", "hero.subline", home.hero.subline],
  ["home", "hero.ctas", join(home.hero.ctas.map(label))],
  ["home", "story.heading", home.story.heading],
  ...home.story.paragraphs.map((p, i): Expectation => ["home", `story.paragraphs[${i}]`, p]),
  ["home", "capitalNature.heading", home.capitalNature.heading],
  ["home", "capitalNature.body", home.capitalNature.body],
  ["home", "capitalNature.icons", join(home.capitalNature.icons.map((i) => i.label))],
  ...read<ChoiceCardEntry>("choices").map((c, i): Expectation => [
    "home",
    `choose.cards[${i}]`,
    `${c.title} ${c.body} → ${c.linkLabel}`,
  ]),
  ["home", "visit.heading", home.visit.heading],
  ["home", "visit.body", home.visit.body],
  [
    "home",
    "partners.logos",
    join(read<Partner>("partners").map((p) => (p.qualifier ? `${p.name} ${p.qualifier}` : p.name))),
  ],
  ["home", "closing.line", home.closing.line],
  ["home", "closing.cta", label(home.closing.cta)],
  ...read<FaqItem>("faq").map((f): Expectation => [
    "home",
    `faq.${f.group}[${f.order}]`,
    `${f.question} ${f.answer}`,
  ]),
  // ---------- Capital (deck §2)
  ["capital", "hero.headline", capital.hero.headline],
  ["capital", "hero.subline", capital.hero.subline],
  ["capital", "hero.cta", label(capital.hero.cta)],
  ["capital", "problem.body", capital.problem.body],
  ["capital", "offer.heading", capital.offer.heading],
  ["capital", "offer.stack", capital.offer.stack.join(" ")],
  ["capital", "offer.effort", capital.offer.effort],
  ["capital", "proof.body", capital.proof.body],
  ["capital", "promise.body", capital.promise.body],
  ["capital", "land.body", capital.land.body],
  ["capital", "risks.cards", dashed(capital.risks.cards.map((c) => [c.label, c.body]))],
  ["capital", "urgency.body", capital.urgency.body],
  ["capital", "closing.line", capital.closing.line],
  ["capital", "closing.cta", label(capital.closing.cta)],
  // ---------- Markets (deck §3)
  ["markets", "hero.headline", markets.hero.headline],
  ["markets", "hero.subline", markets.hero.subline],
  ["markets", "hero.cta", label(markets.hero.cta)],
  ["markets", "products.tiles", join(markets.products.tiles.map((t) => t.text))],
  ["markets", "possible.body", markets.possible.body],
  ["markets", "why.body", markets.why.body],
  ["markets", "order.steps", numbered(markets.order.steps)],
  ["markets", "closing.line", markets.closing.line],
  ["markets", "closing.cta", label(markets.closing.cta)],
  ["markets", "closing.next", `${markets.closing.next.text} ${markets.closing.next.label}`],
  // ---------- Opportunities (deck §4)
  ["opportunities", "hero.headline", opportunities.hero.headline],
  ["opportunities", "hero.subline", opportunities.hero.subline],
  ["opportunities", "hero.cta", label(opportunities.hero.cta)],
  ["opportunities", "steps", numbered(opportunities.steps.items)],
  [
    "opportunities",
    "roadmap.cards",
    dashed(read<Project>("projects").map((p) => [p.name, p.line])),
  ],
  ["opportunities", "roadmap.more", join(opportunities.roadmap.more)],
  ["opportunities", "early.stack", opportunities.early.stack.join(" ")],
  ["opportunities", "early.price", opportunities.early.price],
  ["opportunities", "proof.body", opportunities.proof.body],
  ["opportunities", "gatherings.body", opportunities.gatherings.body],
  ["opportunities", "gatherings.cta", opportunities.gatherings.cta.label],
  [
    "opportunities",
    "join.partner",
    `${opportunities.join.partner.text} → ${opportunities.join.partner.action.label}`,
  ],
  [
    "opportunities",
    "join.skills",
    `${opportunities.join.skills.text} → ${opportunities.join.skills.action.label}`,
  ],
  [
    "opportunities",
    "join.idea",
    `${opportunities.join.idea.text} → ${opportunities.join.idea.label}`,
  ],
  [
    "opportunities",
    "join.introduce",
    `${opportunities.join.introduce.text} → ${opportunities.join.introduce.action.label}`,
  ],
  ["opportunities", "closing.line", opportunities.closing.line],
  ["opportunities", "closing.cta", label(opportunities.closing.cta)],
  // ---------- About (deck §5)
  ["about", "hero.headline", about.hero.headline],
  ["about", "hero.subline", about.hero.subline],
  ["about", "ch1.body", about.ch1.body],
  ["about", "ch2.body", about.ch2.body],
  ["about", "ch2.quote", `${about.ch2.quote.text} ${about.ch2.quote.attribution}`],
  ["about", "ch3.body", about.ch3.body],
  ["about", "ch3.amazon", about.ch3.amazon],
  ["about", "ch4.body", about.ch4.body],
  ["about", "pillars.intro", about.pillars.intro],
  ["about", "principles.body", about.principles.body],
  ["about", "team.intro", about.team.intro],
  ["about", "team.members", join(read<TeamMember>("team").map((m) => m.name))],
  ["about", "partners.body", about.partners.body],
  ["about", "glossary.items", dashed(about.glossary.items.map((g) => [g.term, g.definition]))],
  ["about", "closing.line", about.closing.line],
  ["about", "closing.cta", label(about.closing.cta)],
  // ---------- Request a call (deck §6)
  ["shared", "contact.headline", contact.headline],
  ["shared", "contact.subline", contact.subline],
  [
    "shared",
    "contact.fields",
    join([
      forms.interest.fields.name,
      forms.interest.fields.email,
      `${contact.form.interest.legend}: ${Object.values(contact.form.interest.options).join(" / ")}`,
      contact.form.bestTimes.legend,
      FIELD_5_IN_DECK,
      contact.form.notes.label,
    ]),
  ],
  ["shared", "contact.button", contact.form.button],
  ["shared", "contact.success", contact.form.success],
  // ---------- footer, media kit, 404 (deck §6)
  ["shared", "footer.line", site.footer.line],
  ["shared", "footer.company", site.footer.company],
  [
    "shared",
    "footer.links",
    join([...Object.values(site.footer.links), ...Object.values(site.footer.legal)]),
  ],
  [
    "shared",
    "footer.newsletter",
    `${site.footer.newsletter} → Email field and ${forms.newsletter.button}`,
  ],
  ["shared", "media.headline", media.headline],
  ["shared", "media.body", `${media.body.before}${media.body.link.label}${media.body.after}`],
  ["shared", "media.intro", media.intro],
  ["shared", "notfound.headline", notFound.headline],
  ["shared", "notfound.body", notFound.body],
  ["shared", "notfound.cta", notFound.cta.label],
  // ---------- forms and small text (deck §7)
  ["forms", "interest.fields", join([forms.interest.fields.name, forms.interest.fields.email])],
  ["forms", "interest.button", forms.interest.button],
  ["forms", "interest.success", forms.interest.success],
  [
    "forms",
    "gatherings.form.fields",
    join([
      forms.gathering.fields.name,
      forms.gathering.fields.email,
      `${forms.gathering.fields.gathering}: ${forms.gathering.options.map((o) => o.label).join(" / ")}`,
      forms.gathering.fields.bring,
    ]),
  ],
  ["forms", "gatherings.form.button", forms.gathering.button],
  ["forms", "gatherings.form.success", forms.gathering.success],
  ["forms", "idea.placeholder", forms.idea.placeholder],
  ["forms", "idea.success", forms.idea.success],
  ["forms", "newsletter.success", forms.newsletter.success],
  ["forms", "forms.consent", `${forms.consent.text} → ${forms.consent.linkLabel}`],
  ["forms", "forms.error", forms.error],
];

describe("copy deck → content JSON (FR-GEN6-004)", () => {
  it.each(
    EXPECTATIONS.map(
      ([section, key, actual]) => [`${section} ${key}`, section, key, actual] as const,
    ),
  )("%s", (_name, section, key, actual) => {
    const expected = deck[section][key];
    expect(expected, `deck key ${key} not found`).toBeDefined();
    expect(actual).toBe(copyOnly(expected));
  });

  it("covers every deck key outside the contact form and the instructions", () => {
    const covered = new Set(EXPECTATIONS.map(([section, key]) => `${section} ${key}`));
    const skipped = /^(pageMeta\/|routing$|legal\.pages$|roadmap\.button$)/;
    const missing = Object.entries(deck).flatMap(([section, keys]) =>
      Object.keys(keys)
        .filter((key) => !skipped.test(key))
        .map((key) => `${section} ${key}`)
        .filter((name) => !covered.has(name)),
    );
    expect(missing).toEqual([]);
  });

  it("takes the strings the instructions quote verbatim (roadmap.button)", () => {
    const button = deck.opportunities["roadmap.button"];
    for (const quoted of [
      opportunities.roadmap.button.label,
      opportunities.roadmap.button.note,
      opportunities.roadmap.button.first,
    ]) {
      expect(button).toContain(`“${quoted}”`);
    }
    expect(opportunities.roadmap.button.label).toBe(forms.interest.button);
  });

  it("titles field 5 with Vaz's legend, not the deck's field text (FR-CON-002)", () => {
    expect(contact.form.channel.legend).toBe("How you’d like to talk");
    expect(deck.shared["contact.fields"]).toContain(` · ${FIELD_5_IN_DECK} · `);
    expect(Object.values(contact.form.channel.options)).toEqual(["Video", "Phone", "WhatsApp"]);
  });

  it("uses the deck's menu labels", () => {
    const { links, callButton } = site.nav;
    expect(deckMenu()).toBe(
      `${[links.capital, links.markets, links.opportunities, links.about].join(" · ")} · [${callButton}] · ES`,
    );
  });

  it("uses the deck's titles and descriptions (FR-SEO6-001)", () => {
    for (const meta of pageMeta) {
      const key = meta.id === "notFound" ? "notfound" : meta.id;
      const section = (Object.keys(deck) as Array<keyof typeof deck>).find(
        (s) => deck[s][`pageMeta/${key}.title`],
      );
      if (!section) continue; // titles the deck lacks are approved candidates
      expect(meta.title, meta.id).toBe(deck[section][`pageMeta/${key}.title`]);
      const description = deck[section][`pageMeta/${key}.description`];
      if (description) expect(meta.description, meta.id).toBe(description);
    }
    expect(
      pageMeta.filter((m) => m.id !== "contactThanks" && m.id !== "contactError"),
    ).toHaveLength(8);
  });
});

describe("section headings without a content key (FR-GEN6-008)", () => {
  const HEADINGS: Array<[string, string]> = [
    ["FAQ", home.faq.heading],
    ["Why you can trust it", capital.proof.heading],
    ["Our no-pressure promise", capital.promise.heading],
    ["Prefer land?", capital.land.heading],
    ["What could go wrong", capital.risks.heading],
    ["Why now", capital.urgency.heading],
    ["What we supply", markets.products.heading],
    ["Already possible", markets.possible.heading],
    ["Why buy through us", markets.why.heading],
    ["How ordering works", markets.order.heading],
    ["How it works", opportunities.steps.heading],
    ["The projects", opportunities.roadmap.heading],
    ["What early supporters get", opportunities.early.heading],
    ["Why it’s more than an idea", opportunities.proof.heading],
    ["Gatherings", opportunities.gatherings.heading],
    ["Bring something", opportunities.join.heading],
    ["Chapter 1 – How it began", about.ch1.heading],
    ["Chapter 2 – The founder", about.ch2.heading],
    ["Chapter 3 – The Chaco, split in two", about.ch3.heading],
    ["Chapter 4 – What we’re building now", about.ch4.heading],
    ["How it fits together", about.pillars.heading],
    ["How we work", about.principles.heading],
    ["Team", about.team.heading],
    ["Who we work with", about.partners.heading],
    ["Words we use", about.glossary.heading],
  ];

  it("has exactly the 25 approved headings", () => {
    expect(HEADINGS).toHaveLength(25);
  });

  it.each(HEADINGS)("%s: in the deck and in the content", (heading, actual) => {
    expect(sectionHeadings()).toContain(heading);
    expect(actual).toBe(heading);
  });

  it("names the hidden cards heading and the FAQ groups as the deck does", () => {
    const headings = sectionHeadings();
    expect(headings).toContain(home.choose.heading);
    for (const group of Object.values(home.faq.groups)) expect(headings).toContain(group);
    // the fold's label is quoted in a layout note: " roadmap.more (folded under “More ideas”)"
    expect(readDeckLines().join("\n")).toContain(
      `(folded under “${opportunities.roadmap.moreLabel}”)`,
    );
  });
});
