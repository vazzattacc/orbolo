import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import type { CapitalPage } from "../../src/lib/capital/schema";
import type { ContactPage } from "../../src/lib/contact/schema";
import type { FaqItem } from "../../src/lib/faq/schema";
import type { Forms } from "../../src/lib/forms/schema";
import type { MarketsPage } from "../../src/lib/markets/schema";
import type { AboutPage } from "../../src/lib/about/schema";
import type { MediaPage } from "../../src/lib/media/schema";
import type { NotFoundContent } from "../../src/lib/notFound/schema";
import type { TeamMember } from "../../src/lib/team/schema";
import type { OpportunitiesPage } from "../../src/lib/opportunities/schema";
import type { Project } from "../../src/lib/projects/schema";
import type { HomePage } from "../../src/lib/home/schema";
import type { Partner } from "../../src/lib/partners/schema";
import type { ChoiceCardEntry } from "../../src/lib/choices/schema";
import type { Site } from "../../src/lib/site/schema";

// specs/006-site-restructure FR-TEST6-003, SC-001: every content string a page
// is built from is in the page as written. (The content equals the deck:
// tests/unit/deck-fidelity.test.ts.) textContent, not innerText: CSS
// uppercases headings and closed <details> have no innerText. Reduced motion,
// so the heading reveal never splits a heading into characters.
test.use({ reducedMotion: "reduce" });

function read<T>(name: string): T[] {
  const url = new URL(`../../src/content/${name}/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, "utf-8")) as T[];
}
const one = <T extends { id: string }>(name: string) => read<T>(name).find((e) => e.id === name)!;
const squash = (text: string) => text.replace(/\s+/g, " ").trim();

async function expectAll(page: Page, scope: string, strings: string[]) {
  const text = squash((await page.locator(scope).textContent()) ?? "");
  const missing = strings.map(squash).filter((s) => !text.includes(s));
  expect(missing, `${scope} is missing these strings`).toEqual([]);
}

const site = one<Site>("site");

test("menu and footer carry their content", async ({ page }) => {
  await page.goto("/");
  await expectAll(page, "nav[data-nav]", [...Object.values(site.nav.links), site.nav.callButton]);
  await expectAll(page, "footer", [
    site.footer.line,
    site.footer.company,
    site.footer.newsletter,
    ...Object.values(site.footer.links),
    site.footer.copyright.replace("{year}", String(new Date().getFullYear())),
  ]);
});

test("Home carries every string of its content", async ({ page }) => {
  const home = one<HomePage>("home");
  await page.goto("/");
  await expectAll(page, "main", [
    home.hero.headline,
    home.hero.subline,
    ...home.hero.ctas.map((c) => c.label),
    home.story.heading,
    ...home.story.paragraphs,
    home.capitalNature.heading,
    home.capitalNature.body,
    ...home.capitalNature.icons.map((i) => i.label),
    home.choose.heading,
    ...read<ChoiceCardEntry>("choices").flatMap((c) => [c.title, c.body, c.linkLabel]),
    home.visit.heading,
    home.visit.body,
    ...read<Partner>("partners").map((p) => (p.qualifier ? `${p.name} ${p.qualifier}` : p.name)),
    home.closing.line,
    home.closing.cta.label,
    home.faq.heading,
    ...Object.values(home.faq.groups),
    ...read<FaqItem>("faq").flatMap((f) => [f.question, f.answer]),
  ]);
});

test("Capital carries every string of its content", async ({ page }) => {
  const capital = one<CapitalPage>("capital");
  await page.goto("/capital");
  await expectAll(page, "main", [
    capital.hero.headline,
    capital.hero.subline,
    capital.hero.cta.label,
    capital.problem.body,
    capital.offer.heading,
    ...capital.offer.stack,
    capital.offer.effort,
    capital.proof.heading,
    capital.proof.body,
    capital.promise.heading,
    capital.promise.body,
    capital.land.heading,
    capital.land.body,
    capital.risks.heading,
    ...capital.risks.cards.flatMap((c) => [c.label, c.body]),
    capital.urgency.heading,
    capital.urgency.body,
    capital.closing.line,
    capital.closing.cta.label,
  ]);
});

test("Request a call carries every string of its content, on the page and in the panel", async ({
  page,
}) => {
  const contact = one<ContactPage>("contact");
  const forms = one<Forms>("forms");
  const { form } = contact;
  const strings = [
    forms.interest.fields.name,
    forms.interest.fields.email,
    form.interest.legend,
    ...Object.values(form.interest.options),
    form.bestTimes.legend,
    form.bestTimes.days.legend,
    ...Object.values(form.bestTimes.days.options),
    form.bestTimes.parts.legend,
    ...Object.values(form.bestTimes.parts.options),
    form.bestTimes.zoneLabel,
    form.channel.legend,
    ...Object.values(form.channel.options),
    form.phone.label,
    form.phone.hint,
    form.notes.label,
    form.button,
    forms.consent.text,
  ];
  await page.goto("/contact");
  await expectAll(page, "main", [contact.headline, contact.subline, ...strings]);
  await page.goto("/");
  await expectAll(page, "dialog#panel-call", [contact.headline, contact.subline, ...strings]);
});

test("Markets carries every string of its content (the order buttons wait for their page)", async ({
  page,
}) => {
  const markets = one<MarketsPage>("markets");
  await page.goto("/markets");
  await expectAll(page, "main", [
    markets.hero.headline,
    markets.hero.subline,
    markets.products.heading,
    ...markets.products.tiles.map((t) => t.text),
    markets.possible.heading,
    markets.possible.body,
    markets.why.heading,
    markets.why.body,
    markets.order.heading,
    ...markets.order.steps,
    markets.closing.line,
    markets.closing.next.text,
    markets.closing.next.label,
  ]);
});

test("Opportunities carries every string of its content", async ({ page }) => {
  const opp = one<OpportunitiesPage>("opportunities");
  const forms = one<Forms>("forms");
  await page.goto("/opportunities");
  await expectAll(page, "main", [
    opp.hero.headline,
    opp.hero.subline,
    opp.hero.cta.label,
    opp.steps.heading,
    ...opp.steps.items,
    opp.roadmap.heading,
    ...read<Project>("projects").flatMap((p) => [p.name, p.line]),
    opp.roadmap.button.label,
    opp.roadmap.button.note,
    opp.roadmap.button.first,
    opp.roadmap.moreLabel,
    ...opp.roadmap.more,
    opp.early.heading,
    ...opp.early.stack,
    opp.early.price,
    opp.proof.heading,
    opp.proof.body,
    forms.interest.fields.name,
    forms.interest.fields.email,
    forms.interest.button,
    opp.gatherings.heading,
    opp.gatherings.body,
    opp.gatherings.cta.label,
    opp.join.heading,
    opp.join.partner.text,
    opp.join.partner.action.label,
    opp.join.skills.text,
    opp.join.skills.action.label,
    opp.join.idea.text,
    opp.join.idea.label,
    opp.join.introduce.text,
    opp.join.introduce.action.label,
    opp.closing.line,
    opp.closing.cta.label,
    forms.idea.label,
    forms.gathering.title,
    forms.gathering.fields.gathering,
    ...forms.gathering.options.map((o) => o.label),
    forms.gathering.fields.bring,
    forms.gathering.button,
  ]);
});

test("About carries every string of its content", async ({ page }) => {
  const about = one<AboutPage>("about");
  await page.goto("/about");
  await expectAll(page, "main", [
    about.hero.headline,
    about.hero.subline,
    ...[about.ch1, about.ch2, about.ch3, about.ch4].flatMap((c) => [c.heading, c.body]),
    about.ch2.quote.text,
    about.ch2.quote.attribution,
    about.ch3.amazon,
    about.pillars.heading,
    about.pillars.intro,
    ...about.pillars.parts.map((p) => p.label),
    about.principles.heading,
    about.principles.body,
    about.team.heading,
    about.team.intro,
    ...read<TeamMember>("team").map((m) => m.name),
    about.partners.heading,
    about.partners.body,
    about.glossary.heading,
    ...about.glossary.items.flatMap((g) => [g.term, g.definition]),
    about.closing.line,
    about.closing.cta.label,
  ]);
});

test("the media kit and the 404 page carry every string of their content", async ({ page }) => {
  const media = one<MediaPage>("media");
  await page.goto("/media");
  await expectAll(page, "main", [
    media.headline,
    `${media.body.before}${media.body.link.label}${media.body.after}`,
    media.introLabel,
    media.intro,
  ]);
  const notFound = one<NotFoundContent>("notFound");
  await page.goto("/this-does-not-exist");
  await expectAll(page, "main", [notFound.headline, notFound.body, notFound.cta.label]);
});

test("the footer newsletter carries its text", async ({ page }) => {
  const forms = one<Forms>("forms");
  await page.goto("/");
  await expectAll(page, "footer", [forms.newsletter.label, forms.newsletter.button]);
});
