import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-GEN6-006, FR-NAV6-002, Assumption A-ES: a
// Spanish page exists only once translated. None is yet, so no page offers
// the switch, every old /es URL forwards to its English twin, and the
// sitemap lists English only. (Building a page once its "-es" entry exists:
// tests/unit/published-locales.test.ts; that unbuilt Spanish routes answer
// 404 in what ships: locales-production.spec.ts.)
const PAGES = [
  "/",
  "/capital",
  "/markets",
  "/opportunities",
  "/about",
  "/media",
  "/contact",
  "/privacy",
];

test("no page offers a language switch while no Spanish page exists", async ({ page }) => {
  for (const route of PAGES) {
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("navigation", { name: "Primary" }).locator("[hreflang]"),
    ).toHaveCount(0);
  }
});

for (const [from, to] of [
  ["/es", "/"],
  ["/es/invest", "/capital"],
  ["/es/land", "/capital"],
  ["/es/beef", "/markets"],
  ["/es/about", "/about"],
  ["/es/contact", "/contact"],
] as const) {
  test(`${from} forwards to ${to}`, async ({ page }) => {
    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`${to === "/" ? "" : to}/?$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
}

test("the sitemap lists no Spanish page", async ({ request }) => {
  const body = await (await request.get("/sitemap.xml")).text();
  expect(body).not.toContain("orbolo.com/es");
});
