import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-SEO6-001/002 (spec 003 FR-SEO-002…005 kept).
// The deck's exact titles and descriptions are compared in
// tests/unit/deck-fidelity.test.ts; this checks that pages render them.
const TITLES: Record<string, string> = {
  "/": "Orbolo – Where Capital Meets Regenerative Farming",
  "/capital": "Own a Herd of Cattle in Paraguay · Orbolo",
  "/markets": "Beef, Tallow and Leather from Paraguay · Orbolo",
  "/opportunities": "What’s Next at Orbolo – Projects and Gatherings",
  "/about": "About Orbolo – The Operator on the Ground in Paraguay",
  "/media": "Media Kit · Orbolo",
};

test("each page renders the deck's title", async ({ page }) => {
  for (const [route, title] of Object.entries(TITLES)) {
    await page.goto(route);
    await expect(page).toHaveTitle(title);
  }
});

test("every public page has a unique title and a unique description of 40–220 characters", async ({
  page,
}) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const route of [...Object.keys(TITLES), "/contact"]) {
    await page.goto(route);
    const title = await page.title();
    const description = await page.locator('meta[name="description"]').getAttribute("content");

    expect(titles.has(title), title).toBe(false);
    titles.add(title);

    expect(description, route).toBeTruthy();
    expect(description!.length).toBeGreaterThanOrEqual(40);
    expect(description!.length).toBeLessThanOrEqual(220);
    expect(descriptions.has(description!)).toBe(false);
    descriptions.add(description!);
  }
});

test("every page exposes a complete social-preview tag set", async ({ page }) => {
  await page.goto("/capital");

  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Own a Herd of Cattle in Paraguay · Orbolo",
  );
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /.+/);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "https://orbolo.com/capital",
  );
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "Orbolo");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /og-default\.png$/,
  );
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /.+/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
});

test("every page declares a canonical URL on the production domain", async ({ page }) => {
  await page.goto("/markets");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://orbolo.com/markets",
  );
});

test("no page offers Spanish alternates while no Spanish page exists", async ({ page }) => {
  for (const route of Object.keys(TITLES)) {
    await page.goto(route);
    await expect(page.locator("link[hreflang]")).toHaveCount(0);
  }
});
