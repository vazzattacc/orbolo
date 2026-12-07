import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// specs/006-site-restructure FR-A11Y6-*, SC-008: axe finds no WCAG 2.2 AA
// violation on any page at 390 and 1440 px, with every panel closed and with
// each panel open. Contrast over photos is measured by photo-contrast.spec.ts,
// since axe cannot see text over images.
test.use({ reducedMotion: "reduce" });

const ROUTES = [
  "/",
  "/capital",
  "/markets",
  "/opportunities",
  "/about",
  "/media",
  "/contact",
  "/404",
  "/privacy",
  "/terms",
];
const SIZES = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
];

async function violations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations.map(
    (v) => `${v.id}: ${v.nodes.length} node(s), e.g. ${v.nodes[0]?.html.slice(0, 120)}`,
  );
}

for (const size of SIZES) {
  test.describe(`at ${size.width}px`, () => {
    test.use({ viewport: size });

    for (const route of ROUTES) {
      test(`${route}: no violation with the panels closed`, async ({ page }) => {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        expect(await violations(page)).toEqual([]);
      });
    }

    test("the Request a call panel, open", async ({ page }) => {
      await page.goto("/");
      await page.locator("#panel-call form[data-form-ready]").waitFor({ state: "attached" });
      await page.locator("[data-nav]").getByRole("link", { name: "Request a call" }).click();
      await expect(page.locator("dialog#panel-call")).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });

    test("the I’m in panel and the Apply for a seat panel, open", async ({ page }) => {
      await page.goto("/opportunities");
      await page.locator("#panel-interest form[data-form-ready]").waitFor({ state: "attached" });
      await page.locator("[data-panel-open='interest']").first().click();
      await expect(page.locator("dialog#panel-interest")).toBeVisible();
      expect(await violations(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await page
        .locator('[data-section="gatherings"]')
        .getByRole("button", { name: "Apply for a seat" })
        .click();
      await expect(page.locator("dialog#panel-gathering")).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });

    test("a form showing its errors", async ({ page }) => {
      await page.goto("/contact");
      await page.locator('form[data-form="contact"][data-form-ready]').waitFor();
      await page.locator('form[data-form="contact"] [data-form-send]').click();
      await expect(page.locator("[data-form-root='contact'] [data-form-summary]")).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });
  });
}
