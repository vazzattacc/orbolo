import { expect, test } from "@playwright/test";

// specs/006-site-restructure US2 AS2, FR-HOME-001/002/003/005/008.
test("the sections come in deck order", async ({ page }) => {
  await page.goto("/");
  expect(
    await page
      .locator("main [data-section]")
      .evaluateAll((s) => s.map((e) => e.getAttribute("data-section"))),
  ).toEqual(["hero", "story", "capital-nature", "choose", "visit", "partners", "closing", "faq"]);
});

test("the story has its four paragraphs with a photo between each pair", async ({ page }) => {
  await page.goto("/");
  const story = page.locator('[data-section="story"]');
  await expect(story.getByRole("heading", { level: 2 })).toHaveText("Make the best farm the norm");
  expect(await story.locator("p, figure").evaluateAll((els) => els.map((e) => e.tagName))).toEqual([
    "P",
    "FIGURE",
    "P",
    "FIGURE",
    "P",
    "FIGURE",
    "P",
  ]);
  for (const img of await story.locator("figure img").all()) {
    expect(((await img.getAttribute("alt")) ?? "").length).toBeGreaterThan(0);
  }
});

test("Capital and nature: seven labels as text, no icons yet (FR-HOME-008)", async ({ page }) => {
  await page.goto("/");
  const strip = page.locator('[data-section="capital-nature"] li');
  expect(await strip.allTextContents()).toEqual([
    "Lower costs",
    "Resilience",
    "Market access",
    "Lasting value",
    "A real asset",
    "Carbon",
    "Biodiversity",
  ]);
  await expect(page.locator('[data-section="capital-nature"] img')).toHaveCount(0);
});

test("Come and see it: two photos, no map and no logo yet; closing has its button", async ({
  page,
}) => {
  await page.goto("/");
  const visit = page.locator('[data-section="visit"]');
  await expect(visit.locator("img[data-photo]")).toHaveCount(2);
  await expect(visit.locator(".visit__map, .visit__logo")).toHaveCount(0);
  const closing = page.locator('[data-section="closing"]');
  await expect(closing.getByRole("heading", { level: 2 })).toHaveText(
    "Every good project starts with a conversation.",
  );
  await expect(closing.getByRole("link", { name: "Request a call" })).toHaveAttribute(
    "href",
    "/contact",
  );
  // the working labels are never shown
  for (const label of ["Hero", "Story", "Partner band", "Closing"]) {
    await expect(page.locator("main").getByText(label, { exact: true })).toHaveCount(0);
  }
});

test("hero first, then the three cards under a visually hidden heading", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Investing in nature is a smart business decision.",
  );
  await expect(page.locator("[data-section]").first()).toHaveAttribute("data-section", "hero");

  const heading = page.getByRole("heading", { name: "Your part in it", level: 2 });
  await expect(heading).toHaveCount(1);
  expect(await heading.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);

  const cards = page.locator("[data-choice-card]");
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).not.toBeInViewport();
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator("img")).toBeVisible();
    await expect(card.getByRole("heading", { level: 3 })).toBeVisible();
  }
});

test("the hero's buttons: See the opportunities, and Request a call without a preselection", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator('[data-section="hero"]');
  await expect(hero.getByRole("link", { name: "See the opportunities" })).toHaveAttribute(
    "href",
    "/opportunities",
  );
  const call = hero.getByRole("link", { name: "Request a call" });
  await expect(call).toHaveAttribute("href", "/contact");
  await expect(call).not.toHaveAttribute("data-interest");
});

test("the word strip and the old heading are gone (FR-HOME-005)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".strip")).toHaveCount(0);
  await expect(page.getByText("Find your path")).toHaveCount(0);
});

test("the cards are titled with the deck's questions and link to the three pages", async ({
  page,
}) => {
  await page.goto("/");
  const cards = page.locator("[data-choice-card]");
  expect(await cards.getByRole("heading", { level: 3 }).allTextContents()).toEqual([
    "Looking to invest?",
    "Looking for a supplier?",
    "Want to be part of it?",
  ]);
  expect(
    await cards
      .locator("[data-choice-card-link]")
      .evaluateAll((a) => a.map((l) => l.getAttribute("href"))),
  ).toEqual(["/capital", "/markets", "/opportunities"]);
});
