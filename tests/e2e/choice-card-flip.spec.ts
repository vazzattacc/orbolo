import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  await page.locator("[data-choice-card]").first().scrollIntoViewIfNeeded();
});

// spec 001 — FR-004; specs/006-site-restructure FR-HOME-003/004: the link is
// labelled with its page's name
test("clicking a card's front face flips it open, revealing the sentence and the card link", async ({
  page,
}) => {
  const card = page.locator("[data-choice-card]").first();
  const trigger = card.locator("[data-choice-card-trigger]");
  const link = card.locator("[data-choice-card-link]");

  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();

  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(link).toBeVisible();
  await expect(link).toHaveText("Capital");
  await expect(link).toHaveAttribute("href", "/capital");
  await expect(card.locator("[data-choice-card-back]")).toContainText(
    "Put your capital into real assets that grow: cattle today, more asset classes on the way.",
  );

  // The flip itself must not navigate.
  await expect(page).toHaveURL(/\/$/);
});

// spec 001 — FR-005
test("clicking a flipped card anywhere other than the card link flips it back", async ({ page }) => {
  const card = page.locator("[data-choice-card]").first();
  const trigger = card.locator("[data-choice-card-trigger]");
  const back = card.locator("[data-choice-card-back]");

  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  await back.click({ position: { x: 10, y: 10 } });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("clicking the explicit Back control flips a flipped card back", async ({ page }) => {
  const card = page.locator("[data-choice-card]").first();
  const trigger = card.locator("[data-choice-card-trigger]");
  const close = card.locator("[data-choice-card-close]");

  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  await close.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});
