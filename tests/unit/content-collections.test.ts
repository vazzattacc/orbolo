import { describe, expect, it } from "vitest";
import { getAboutPage } from "../../src/lib/about/about-repository";
import { getCapitalPage } from "../../src/lib/capital/capital-repository";
import { getChoiceCards } from "../../src/lib/choices/choice-repository";
import { choiceCardSchema } from "../../src/lib/choices/schema";
import { getFaqGroups } from "../../src/lib/faq/faq-repository";
import { getForms } from "../../src/lib/forms/forms-repository";
import { getHomePage } from "../../src/lib/home/home-repository";
import { homePageSchema } from "../../src/lib/home/schema";
import { getMarketsPage } from "../../src/lib/markets/markets-repository";
import { marketsPageSchema } from "../../src/lib/markets/schema";
import { getMediaPage } from "../../src/lib/media/media-repository";
import { getOpportunitiesPage } from "../../src/lib/opportunities/opportunities-repository";
import { getPartners } from "../../src/lib/partners/partners-repository";
import { getProjects } from "../../src/lib/projects/projects-repository";
import { PROJECT_IDS } from "../../src/lib/projects/schema";
import { action, closing, photoRef } from "../../src/lib/shared/schemas";
import { getSite } from "../../src/lib/site/site-repository";
import { getTeam } from "../../src/lib/team/team-repository";
import { teamMemberSchema } from "../../src/lib/team/schema";

// specs/006-site-restructure FR-TEST6-001: every new collection, schema and
// repository; counts from data-model.md; optional assets may be absent
// (FR-GEN6-005) and malformed entries fail.

describe("page repositories", () => {
  it("return each page's English entry with the deck's counts", async () => {
    const home = await getHomePage();
    expect(home.story.paragraphs).toHaveLength(4);
    expect(home.capitalNature.icons).toHaveLength(7);
    expect(home.capitalNature.icons.every((i) => i.icon === undefined)).toBe(true); // OQ-006-H2
    expect(home.visit.map).toBeUndefined(); // OQ-006-H3
    expect(home.visit.logo).toBeUndefined(); // logo file to come

    const capital = await getCapitalPage();
    expect(capital.offer.stack).toHaveLength(7);
    expect(capital.risks.cards.map((c) => c.label)).toEqual(["Nature", "Markets", "Liquidity"]);
    expect(capital.hero.cta).toMatchObject({ kind: "call", interest: "remote-rancher" });

    const markets = await getMarketsPage();
    expect(markets.products.tiles).toHaveLength(5);
    expect(markets.products.tiles.every((t) => t.photo === undefined)).toBe(true); // R13
    expect(markets.order.steps).toHaveLength(4);
    expect(markets.hero.cta.kind).toBe("order");

    const opportunities = await getOpportunitiesPage();
    expect(opportunities.steps.items).toHaveLength(3);
    expect(opportunities.early.stack).toHaveLength(4);
    expect(opportunities.roadmap.more).toHaveLength(4);
    expect(opportunities.roadmap.button.count).toBe("{n} people are in.");

    const about = await getAboutPage();
    expect(about.glossary.items).toHaveLength(6);
    expect(about.pillars.parts.map((p) => p.href)).toEqual([
      "/capital",
      "/capital#prefer-land",
      "/markets",
      "/opportunities#project-education",
    ]);

    const media = await getMediaPage();
    expect(media.downloads).toEqual([]);
  });

  it("throw for a page without a Spanish entry yet", async () => {
    await expect(getCapitalPage("es")).rejects.toThrow("capital-es");
  });
});

describe("shared collections", () => {
  it("hold the three Home cards in order, each linking to its page", async () => {
    const cards = await getChoiceCards();
    expect(cards.map((c) => [c.destination, c.linkLabel])).toEqual([
      ["/capital", "Capital"],
      ["/markets", "Markets"],
      ["/opportunities", "Opportunities"],
    ]);
    expect(cards.every((c) => c.title.endsWith("?"))).toBe(true);
  });

  it("group the 15 FAQ questions 4 / 7 / 3 / 1 in deck order", async () => {
    const groups = await getFaqGroups();
    expect(groups.map((g) => [g.id, g.items.length])).toEqual([
      ["about", 4],
      ["invest", 7],
      ["buy", 3],
      ["visit", 1],
    ]);
  });

  it("list partners, team and projects in order, without assets for now", async () => {
    const partners = await getPartners();
    expect(partners).toHaveLength(4);
    expect(partners[0].qualifier).toBe("(member)");
    expect(partners.every((p) => p.logo === undefined)).toBe(true);

    const team = await getTeam();
    expect(team.map((m) => m.name)).toHaveLength(5);
    expect(team.every((m) => m.role === undefined && m.photo === undefined)).toBe(true);

    const projects = await getProjects();
    expect(projects.map((p) => p.projectId)).toEqual([...PROJECT_IDS]);
    expect(projects.every((p) => p.photo === undefined)).toBe(true);
  });

  it("hold the interface and form text", async () => {
    const site = await getSite();
    expect(site.footer.copyright).toContain("{year}");
    expect(site.nav.callButton).toBe("Request a call");
    const forms = await getForms();
    expect(forms.gathering.options.map((o) => o.id)).toEqual([
      "villa-weiss-2027-04",
      "paraguay-2027-10",
    ]);
  });
});

describe("schemas reject malformed content", () => {
  it("accepts only library photo names", () => {
    expect(photoRef.safeParse({ name: "florian", alt: "x" }).success).toBe(true);
    expect(photoRef.safeParse({ name: "hero-mist", alt: "x" }).success).toBe(false);
  });

  it("never accepts a bare # or an external link as a button target", () => {
    expect(action.safeParse({ kind: "link", label: "x", href: "#" }).success).toBe(false);
    expect(action.safeParse({ kind: "link", label: "x", href: "https://x.test" }).success).toBe(
      false,
    );
    expect(action.safeParse({ kind: "link", label: "x", href: "#projects" }).success).toBe(true);
    expect(action.safeParse({ kind: "call", label: "x", interest: "beef" }).success).toBe(false);
  });

  it("allows a closing without a collage, but not with two photos", () => {
    expect(closing.safeParse({ line: "x", cta: { kind: "call", label: "x" } }).success).toBe(true);
    const two = [
      { name: "florian", alt: "" },
      { name: "florian", alt: "" },
    ];
    expect(
      closing.safeParse({ line: "x", cta: { kind: "call", label: "x" }, photos: two }).success,
    ).toBe(false);
  });

  it("insists on the deck's counts", async () => {
    const home = await getHomePage();
    const short = { ...home, story: { ...home.story, paragraphs: home.story.paragraphs.slice(1) } };
    expect(homePageSchema.safeParse(short).success).toBe(false);
    const markets = await getMarketsPage();
    const linked = {
      ...markets,
      products: { ...markets.products, tiles: markets.products.tiles.slice(1) },
    };
    expect(marketsPageSchema.safeParse(linked).success).toBe(false);
  });

  it("rejects a card whose photo has no description, or whose target is external", () => {
    const card = {
      id: "capital",
      title: "Looking to invest?",
      body: "x",
      linkLabel: "Capital",
      destination: "/capital",
      photo: { name: "orbolo-gauchos", alt: "Riders." },
    };
    expect(choiceCardSchema.safeParse(card).success).toBe(true);
    expect(
      choiceCardSchema.safeParse({ ...card, photo: { name: "orbolo-gauchos", alt: "" } }).success,
    ).toBe(false);
    expect(choiceCardSchema.safeParse({ ...card, destination: "https://x.test" }).success).toBe(
      false,
    );
  });

  it("allows a team member with only a name", () => {
    expect(teamMemberSchema.safeParse({ id: "a", name: "A", order: 1 }).success).toBe(true);
  });
});
