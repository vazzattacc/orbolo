import { expect, test } from "@playwright/test";

// spec 001 — FR-009, FR-016, User Story 2 acceptance scenarios 1-2
test("keyboard-only: Tab + Enter opens a card and moves focus to the card link, Enter navigates", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();

  const firstTrigger = page.locator("[data-choice-card-trigger]").first();
  await firstTrigger.focus();
  await expect(firstTrigger).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(firstTrigger).toHaveAttribute("aria-expanded", "true");

  const link = page.locator("[data-choice-card-link]").first();
  await expect(link).toBeFocused();

  const href = await link.getAttribute("href");
  await Promise.all([page.waitForURL(`**${href}`), page.keyboard.press("Enter")]);
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("keyboard-only: Escape flips a card back and returns focus to its trigger", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();

  const firstTrigger = page.locator("[data-choice-card-trigger]").first();
  await firstTrigger.focus();
  await page.keyboard.press("Enter");
  await expect(firstTrigger).toHaveAttribute("aria-expanded", "true");

  await page.keyboard.press("Escape");
  await expect(firstTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(firstTrigger).toBeFocused();
});
