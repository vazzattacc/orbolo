import { expect, test, type Page } from "@playwright/test";

// specs/006-site-restructure FR-IMG6-001…005, research.md R13 (approved by
// Vaz 2026-11-25): each slot shows its photo. Photos are identified by
// data-photo, never by URL: image URLs differ between `astro dev` and the
// build. SLOTS checks loading and framing per slot; TABLE checks the whole
// approved table, page by page, in document order.
const SIZES = [
  { name: "390", width: 390, height: 844 },
  { name: "1440", width: 1440, height: 900 },
];

const SLOTS: Array<{ route: string; slot: string; selector: string; photo: string }> = [
  { route: "/", slot: "Home hero", selector: ".phero__media img", photo: "pasture-herd" },
  {
    route: "/",
    slot: "Home card: Capital",
    selector: "[data-choice-card]:nth-child(1) img",
    photo: "orbolo-gauchos",
  },
  {
    route: "/",
    slot: "Home card: Markets",
    selector: "[data-choice-card]:nth-child(2) img",
    photo: "orbolo-herd",
  },
  {
    route: "/",
    slot: "Home card: Opportunities",
    selector: "[data-choice-card]:nth-child(3) img",
    photo: "orbolo-palms",
  },
  {
    route: "/capital",
    slot: "Capital hero",
    selector: ".phero__media img",
    photo: "gaucho-nelore",
  },
  { route: "/markets", slot: "Markets hero", selector: ".phero__media img", photo: "cow-grazing" },
  {
    route: "/opportunities",
    slot: "Opportunities hero",
    selector: ".phero__media img",
    photo: "orbolo-palms",
  },
  { route: "/about", slot: "About hero", selector: ".phero__media img", photo: "shade-tree" },
  { route: "/media", slot: "Media kit hero", selector: ".phero__media img", photo: "pasture-top" },
  { route: "/contact", slot: "Contact hero", selector: ".phero__media img", photo: "brahman-four" },
  { route: "/404", slot: "404 hero", selector: ".phero__media img", photo: "orbolo-walk" },
];
const ROUTES = [...new Set(SLOTS.map((s) => s.route))];

async function decoded(page: Page, selector: string) {
  const img = page.locator(selector).first();
  // not scrollIntoViewIfNeeded(): it waits for the element to hold still, and the hero photo drifts forever
  await img.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await expect
    .poll(
      () =>
        img.evaluate(
          (el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0,
        ),
      { message: `${selector} has loaded and decoded`, timeout: 15_000 },
    )
    .toBe(true);
}

for (const size of SIZES) {
  test.describe(`at ${size.name}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    for (const slot of SLOTS) {
      test(`${slot.slot} shows ${slot.photo}`, async ({ page }) => {
        await page.goto(slot.route);
        const img = page.locator(slot.selector);
        await expect(img).toHaveCount(1);
        await expect(img).toHaveAttribute("data-photo", slot.photo);
        await decoded(page, slot.selector);
      });
    }

    for (const route of ROUTES) {
      test(`${route}: no photo appears twice on the page`, async ({ page }) => {
        await page.goto(route);
        const names = await page
          .locator("img[data-photo]")
          .evaluateAll((imgs) => imgs.map((i) => i.getAttribute("data-photo")));
        expect(names.length).toBe(new Set(names).size);
      });
    }
  });
}

test("every photo goes through the image pipeline: no plain image from /images/site", async ({
  page,
}) => {
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.locator('img[src^="/images/site/"]'), route).toHaveCount(0);
  }
});

test("hero photos are decorative; card photos describe what they show, not Orbolo's own ranch", async ({
  page,
}) => {
  for (const route of ROUTES) {
    await page.goto(route);
    for (const img of await page
      .locator(".phero__media img, .band__bg img, .cta__collage img")
      .all()) {
      await expect(img).toHaveAttribute("alt", "");
    }
  }
  await page.goto("/");
  for (const img of await page.locator("[data-choice-card] img").all()) {
    const alt = (await img.getAttribute("alt")) ?? "";
    expect(alt.length).toBeGreaterThan(0);
    expect(alt).not.toMatch(/orbolo|tapir|paraguay|chaco/i);
  }
});

// research.md R13, the whole table: every photo on every page, by section, in
// document order. Home's cards use the byte-identical `orbolo-*` copies of
// investors / buyers / landowners (R13 note). Slots marked "none" in the
// table (Markets tiles and team, project cards, Villa Weiss) have no photo.
const TABLE: Record<string, string[]> = {
  "/": [
    "hero:pasture-herd",
    "story:shade-tree",
    "story:nelore-herd",
    "story:pasture-top",
    "choose:orbolo-gauchos",
    "choose:orbolo-herd",
    "choose:orbolo-palms",
    "visit:orbolo-walk",
    "visit:orbolo-cattle-shade",
    "closing:brahman-four",
    "closing:florian",
    "closing:cow-grazing",
  ],
  "/capital": [
    "hero:gaucho-nelore",
    "proof:orbolo-gauchos",
    "proof:orbolo-herd",
    "closing:brahman-four",
    "closing:grazing-bright",
    "closing:cows-bells",
  ],
  "/markets": [
    "hero:cow-grazing",
    "closing:orbolo-herd",
    "closing:grazing-bright",
    "closing:shade-tree",
  ],
  "/opportunities": ["hero:orbolo-palms", "proof:orbolo-cattle-shade"],
  "/about": [
    "hero:shade-tree",
    "ch1:grazing-bright",
    "ch2:florian",
    "ch3:calves-sky",
    "ch4:orbolo-gauchos",
    "closing:nelore-herd",
    "closing:orbolo-walk",
    "closing:orbolo-cattle-shade",
  ],
  "/media": ["hero:pasture-top"],
  "/contact": ["hero:brahman-four"],
  "/404": ["hero:orbolo-walk"],
};

for (const [route, photos] of Object.entries(TABLE)) {
  test(`${route}: shows exactly the photos of the approved table (R13)`, async ({ page }) => {
    await page.goto(route);
    const shown = await page
      .locator("main [data-photo]")
      .evaluateAll((els) =>
        els.map(
          (e) =>
            `${e.closest("[data-section]")?.getAttribute("data-section")}:${e.getAttribute("data-photo")}`,
        ),
      );
    expect(shown).toEqual(photos);
  });
}

test("no page shows two copies of the same picture (R13 note)", async ({ page }) => {
  const same = [
    ["orbolo-herd", "buyers"],
    ["orbolo-gauchos", "investors"],
    ["orbolo-palms", "landowners"],
  ];
  for (const route of Object.keys(TABLE)) {
    await page.goto(route);
    const names = await page
      .locator("[data-photo]")
      .evaluateAll((els) => els.map((e) => e.getAttribute("data-photo")));
    for (const pair of same)
      expect(pair.filter((n) => names.includes(n)).length, `${route}: ${pair}`).toBeLessThan(2);
  }
});
