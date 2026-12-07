import { expect, test } from "@playwright/test";

// spec 001 — FR-009, FR-011 (mobile-chrome project provides touch emulation)
test("touch: tapping a card flips it open without hover, tapping the card link navigates", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "touch-specific scenario runs under the mobile-chrome project");

  await page.goto("/");

  await page.locator("[data-choice-card-ready]").first().waitFor();
  const card = page.locator("[data-choice-card]").first();
  await card.scrollIntoViewIfNeeded();

  const trigger = card.locator("[data-choice-card-trigger]");
  await trigger.tap();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  const link = card.locator("[data-choice-card-link]");
  const href = await link.getAttribute("href");
  await Promise.all([page.waitForURL(`**${href}`), link.tap()]);
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});
