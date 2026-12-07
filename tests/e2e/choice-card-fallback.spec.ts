import { expect, test } from "@playwright/test";

// spec 001 — FR-022, kept by specs/006-site-restructure FR-HOME-004.
// The first card shows orbolo-gauchos; every size and format of it is blocked.
test("a card whose image fails to load renders the branded fallback, card stays interactive", async ({
  page,
}) => {
  await page.route(/orbolo-gauchos/, (route) => route.abort("failed"));

  await page.goto("/");

  await page.locator("[data-choice-card-ready]").first().waitFor();
  const card = page.locator("[data-choice-card]").first();
  await card.scrollIntoViewIfNeeded();

  const imageWrap = card.locator(".choice-card__image-wrap");
  await expect(imageWrap).toHaveClass(/choice-card__image-wrap--fallback/);

  // The title and the flip and link interaction remain intact.
  await expect(card.locator("h3").first()).toBeVisible();
  const trigger = card.locator("[data-choice-card-trigger]");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(card.locator("[data-choice-card-link]")).toBeVisible();
});
