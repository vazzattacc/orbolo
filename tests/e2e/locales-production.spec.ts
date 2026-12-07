import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-GEN6-006, run against the production build
// (`astro dev` answers 500 for a route its getStaticPaths doesn't list; a
// static build simply doesn't have the page). No page is translated yet.
test("Spanish pages of the new site are not built", async ({ request }) => {
  for (const route of ["/es/capital", "/es/markets", "/es/opportunities", "/es/media"]) {
    expect((await request.get(route)).status(), route).toBe(404);
  }
});

test("the old Spanish URLs are forwarding pages to their English twins", async ({ page }) => {
  // a static build forwards with a page (meta refresh), not a 302: research.md R4
  await page.goto("/es/contact");
  await expect(page).toHaveURL(/\/contact\/?$/);
});
