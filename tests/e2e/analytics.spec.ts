import { expect, test } from "@playwright/test";

// spec 003 — FR-AN-001/002/003/004 (spec 003 R7).
// specs/005-contact-form (US4-AS1): the two thanks pages are counted like any
// other page, by the same site-wide script. Each is its own URL, so Plausible
// can hold one pageview goal per language.
// specs/006-site-restructure: the new pages; Spanish pages are not built for now.
const ROUTES = [
  "/",
  "/capital",
  "/markets",
  "/opportunities",
  "/about",
  "/media",
  "/contact",
  "/contact/thanks",
];

test("the Plausible script tag is present on every page with the right domain and defer", async ({
  page,
}) => {
  for (const route of ROUTES) {
    await page.goto(route);
    const script = page.locator('script[src="https://plausible.io/js/script.js"]');
    await expect(script).toHaveAttribute("data-domain", "orbolo.com");
    await expect(script).toHaveAttribute("defer", "");
  }
});

test("no cookies are set after a full page load", async ({ page, context }) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  const cookies = await context.cookies();
  expect(cookies).toHaveLength(0);
});

test("no consent-banner element exists in the DOM", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  const bannerCandidates = page.locator(
    '[id*="consent" i], [class*="consent" i], [id*="cookie-banner" i], [class*="cookie-banner" i]',
  );
  await expect(bannerCandidates).toHaveCount(0);
});

test("with the Plausible request blocked, the page still renders and the flip cards still work", async ({
  page,
}) => {
  await page.route("https://plausible.io/**", (route) => route.abort());

  // The blocked request itself logs a browser-level "Failed to load
  // resource" line — that's the expected byproduct of the abort below, not
  // an app error, so it's excluded from the assertion.
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && !msg.text().includes("Failed to load resource")) {
      consoleErrors.push(msg.text());
    }
  });

  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const card = page.locator("[data-choice-card]").first();
  await card.scrollIntoViewIfNeeded();
  const trigger = card.locator("[data-choice-card-trigger]");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  expect(consoleErrors).toHaveLength(0);
});

// specs/006-site-restructure FR-GATE6-*, SC-009: on every new page, no cookie,
// no storage, and no request to any other host than the site and Plausible.
for (const route of ROUTES) {
  test(`${route}: no cookie, no storage, no third party except Plausible`, async ({
    page,
    context,
    baseURL,
  }) => {
    const site = new URL(baseURL!).host;
    const foreign: string[] = [];
    page.on("request", (r) => {
      const host = new URL(r.url()).host;
      // the dev preview's forms endpoint is on the reserved .test domain (scripts/ensure-dev-server.mjs);
      // a production build without the endpoint requests nothing (forms-closed-production.spec.ts)
      if (host !== site && host !== "plausible.io" && !host.endsWith(".test"))
        foreign.push(r.url());
    });
    await page.goto(route);
    await page.waitForLoadState("networkidle");
    expect(await context.cookies()).toHaveLength(0);
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
    expect(foreign).toEqual([]);
  });
}
