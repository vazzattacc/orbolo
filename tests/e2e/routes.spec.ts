import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-GEN6-002, US1 AS7, US2 AS6, SC-002.
// In `astro dev` the old routes answer with a redirect; in a static build
// with a forwarding page (research.md R4). Either way the visitor ends on
// the new page.
for (const [from, to] of [
  ["/invest", "/capital"],
  ["/land", "/capital"],
  ["/beef", "/markets"],
] as const) {
  test(`${from} ends at ${to}`, async ({ page }) => {
    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`${to}/?$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}

test("no internal link on any page is broken", async ({ page, request }) => {
  const pages = [
    "/",
    "/capital",
    "/markets",
    "/opportunities",
    "/about",
    "/media",
    "/contact",
    "/404",
  ];
  const targets = new Set<string>();
  for (const route of pages) {
    await page.goto(route);
    const hrefs = await page
      .locator('a[href^="/"]')
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
    for (const href of hrefs) targets.add(href.split("#")[0].split("?")[0] || "/");
  }
  for (const target of targets) {
    const response = await request.get(target);
    expect(response.status(), target).toBeLessThan(400);
  }
});

test("in-page anchors point at an element that exists", async ({ page }) => {
  for (const route of ["/", "/capital", "/markets", "/opportunities", "/about", "/media"]) {
    await page.goto(route);
    const ids = await page
      .locator('main a[href^="#"]')
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")!.slice(1)));
    for (const id of ids)
      await expect(page.locator(`[id="${id}"]`), `${route}#${id}`).toHaveCount(1);
  }
});
