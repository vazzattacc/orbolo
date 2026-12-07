import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-CAP-001…004, US1 AS1/AS2.
test.beforeEach(async ({ page }) => {
  await page.goto("/capital");
});

test("the sections come in deck order", async ({ page }) => {
  expect(
    await page
      .locator("main [data-section]")
      .evaluateAll((s) => s.map((e) => e.getAttribute("data-section"))),
  ).toEqual([
    "hero",
    "problem",
    "offer",
    "proof",
    "promise",
    "prefer-land",
    "risks",
    "urgency",
    "closing",
  ]);
});

test("the problem sits on the darkest forest, with no heading of its own", async ({ page }) => {
  const problem = page.locator('[data-section="problem"]');
  expect(await problem.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    "rgb(38, 53, 24)",
  );
  await expect(problem.getByRole("heading")).toHaveCount(0);
  await expect(page.locator("main").getByText("The problem", { exact: true })).toHaveCount(0);
});

test("the offer: one box with the seven items in order, the effort line beneath", async ({
  page,
}) => {
  const offer = page.locator('[data-section="offer"]');
  await expect(offer.getByRole("heading", { level: 2 })).toHaveText("Here’s everything you get");
  const items = offer.locator(".stack li");
  await expect(items).toHaveCount(7);
  await expect(items.first()).toHaveText(
    "Your own cattle, each with her official ear tag, listed in your contract",
  );
  await expect(offer.locator(".stack__closing")).toHaveText(
    "Your part: one call, one contract. That’s it.",
  );
});

test("the section titles of FR-GEN6-008 are visible headings", async ({ page }) => {
  for (const heading of [
    "Why you can trust it",
    "Our no-pressure promise",
    "Prefer land?",
    "What could go wrong",
    "Why now",
  ]) {
    await expect(page.getByRole("heading", { name: heading, level: 2 })).toBeVisible();
  }
});

test("three risk cards: Nature, Markets, Liquidity", async ({ page }) => {
  expect(
    await page
      .locator('[data-section="risks"]')
      .getByRole("heading", { level: 3 })
      .allTextContents(),
  ).toEqual(["Nature", "Markets", "Liquidity"]);
});

test("Prefer land? has a stable id, and a link to it lands below the menu (FR-ABOUT-002)", async ({
  page,
}) => {
  await expect(page.locator("#prefer-land")).toHaveCount(1);
  await page.goto("/capital#prefer-land");
  await page.waitForTimeout(800);
  const navBottom = await page
    .locator("[data-nav]")
    .evaluate((n) => n.getBoundingClientRect().bottom);
  const top = await page
    .locator("#prefer-land-heading")
    .evaluate((h) => h.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(navBottom);
});

test("both buttons request a call with Remote Rancher preselected (FR-CAP-002)", async ({
  page,
}) => {
  const buttons = page.getByRole("link", { name: "Request my 15-minute call" });
  await expect(buttons).toHaveCount(2);
  for (const button of await buttons.all()) {
    await expect(button).toHaveAttribute("href", "/contact?interest=remote-rancher");
    await expect(button).toHaveAttribute("data-interest", "remote-rancher");
  }
});

test("the proof photos describe what they show", async ({ page }) => {
  for (const img of await page.locator('[data-section="proof"] img').all()) {
    const alt = (await img.getAttribute("alt")) ?? "";
    expect(alt.length).toBeGreaterThan(0);
    expect(alt).not.toMatch(/tapir|paraguay|chaco/i);
  }
});
