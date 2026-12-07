import { expect, test } from "@playwright/test";

// spec 001 — FR-006, FR-023, FR-024
test("activating the card link navigates to the internal destination; Back returns home", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  const card = page.locator("[data-choice-card]").first();
  await card.scrollIntoViewIfNeeded();

  const link = card.locator("[data-choice-card-link]");
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\//); // internal route only, never an external redirect

  await card.locator("[data-choice-card-trigger]").click();
  await Promise.all([page.waitForURL(`**${href}`), link.click()]);
  await expect(page).toHaveURL(new RegExp(`${href}$`));

  await Promise.all([page.waitForURL("**/"), page.goBack()]);
  await expect(page).toHaveURL(/\/$/);
});

// FR-024 — "the card link" is a real anchor, present and reachable even
// without the flip having been triggered via JS.
test("the card link is a real anchor present in the DOM before any flip interaction", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  const link = page.locator("[data-choice-card-link]").first();
  await expect(link).toHaveAttribute("href", /^\//);
  expect(await link.evaluate((el) => el.tagName)).toBe("A");
});
