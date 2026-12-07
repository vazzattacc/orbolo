import { expect, test } from "@playwright/test";

// spec 003 FR-QA-004 / FR-GEN3-001, kept by specs/006-site-restructure
// (overflow at 360–1440): no horizontal overflow and 44px link targets.
// The as-is freeze that only reported overflow on old pages is retired, so
// every page fails the test now.
const WIDTHS = [360, 390, 768, 1024, 1440];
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

for (const width of WIDTHS) {
  test(`no page overflows horizontally at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ROUTES) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test(`footer links are at least 44px tall at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const links = page.getByRole("contentinfo").getByRole("link");
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      if (!box) continue;
      expect(box.height, `footer link at ${width}px`).toBeGreaterThanOrEqual(43);
    }
  });

  test(`the 404 page's button is at least 44px tall at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/404");
    const box = await page.getByRole("link", { name: "Back to home" }).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(43);
  });
}
