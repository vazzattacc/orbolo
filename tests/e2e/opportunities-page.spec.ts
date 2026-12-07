import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-OPP-001…008, US4 AS1/AS6, US5.
const PROJECTS = [
  ["remote-beekeeper", "Remote Beekeeper"],
  ["buffalo", "Buffalo"],
  ["native-forest", "Native forest"],
  ["education", "Education"],
  ["amazon-to-chaco", "From the Amazon to the Chaco"],
] as const;

test.beforeEach(async ({ page }) => {
  await page.goto("/opportunities");
});

test("the sections come in deck order", async ({ page }) => {
  expect(
    await page
      .locator("main [data-section]")
      .evaluateAll((s) => s.map((e) => e.getAttribute("data-section"))),
  ).toEqual(["hero", "steps", "projects", "early", "proof", "gatherings", "join", "closing"]);
});

test("the closing goes back up to the projects; its arrow is hidden from assistive technology", async ({
  page,
}) => {
  const closing = page.locator('[data-section="closing"]');
  await expect(closing.getByRole("heading", { level: 2 })).toHaveText(
    "Pick one. Click once. We’ll keep you posted.",
  );
  const link = closing.getByRole("link", { name: "See the projects" });
  await expect(link).toHaveAttribute("href", "#projects");
  await expect(link.locator('[aria-hidden="true"]', { hasText: "↑" })).toHaveCount(1);
});

test("the section titles of FR-GEN6-008 are visible headings", async ({ page }) => {
  for (const heading of [
    "How it works",
    "The projects",
    "What early supporters get",
    "Why it’s more than an idea",
    "Gatherings",
    "Bring something",
  ]) {
    await expect(page.getByRole("heading", { name: heading, level: 2 })).toBeVisible();
  }
});

test("how it works: three steps as an ordered list", async ({ page }) => {
  const steps = page.locator('[data-section="steps"] ol > li');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(1)).toContainText("Click “I’m in”. Name and email, nothing more.");
});

test("five project cards with stable ids, no photos yet, each with its button and lines", async ({
  page,
}) => {
  await expect(page.locator("#projects")).toHaveCount(1);
  const cards = page.locator('[data-section="projects"] [data-project]');
  await expect(cards).toHaveCount(5);
  for (const [id, name] of PROJECTS) {
    const card = page.locator(`#project-${id}`);
    await expect(card.getByRole("heading", { level: 3 })).toHaveText(name);
    await expect(card.getByRole("button", { name: `I’m in – ${name}` })).toBeVisible();
    await expect(card.getByRole("button", { name: `I’m in – ${name}` })).toHaveText("I’m in");
    await expect(card).toContainText("No money, no commitment.");
    await expect(card).toContainText("Be one of the first.");
    await expect(card.locator("img")).toHaveCount(0);
  }
});

test("More ideas: closed at load, four ideas as text, no buttons, no donation link", async ({
  page,
}) => {
  const more = page.locator('[data-section="projects"] details');
  await expect(more).toHaveCount(1);
  await expect(more).not.toHaveAttribute("open");
  await expect(more.locator("summary")).toHaveText("More ideas");
  await expect(more.locator("li")).toHaveCount(4);
  await expect(more.locator("li").nth(2)).toContainText("(donations welcome)");
  await expect(more.locator("a, button")).toHaveCount(0);
});

test("See the projects goes to the projects; its arrow is hidden from assistive technology", async ({
  page,
}) => {
  const link = page
    .locator('[data-section="hero"]')
    .getByRole("link", { name: "See the projects" });
  await expect(link).toHaveAttribute("href", "#projects");
  await expect(link.locator('[aria-hidden="true"]', { hasText: "↓" })).toHaveCount(1);
  await link.click();
  await page.waitForTimeout(1600);
  const top = await page
    .locator("#projects-heading")
    .evaluate((h) => h.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(top).toBeLessThan(400);
});

test("Education's card is where About's cycle link lands, below the menu (FR-ABOUT-002)", async ({
  page,
}) => {
  await page.goto("/opportunities#project-education");
  await page.waitForTimeout(800);
  const navBottom = await page
    .locator("[data-nav]")
    .evaluate((n) => n.getBoundingClientRect().bottom);
  const top = await page
    .locator("#project-education")
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(navBottom);
});

test("early supporters: one box with four items and the price line", async ({ page }) => {
  const early = page.locator('[data-section="early"]');
  await expect(early.getByRole("heading", { level: 2 })).toHaveText("What early supporters get");
  await expect(early.locator(".stack li")).toHaveCount(4);
  await expect(early.locator(".stack__closing")).toHaveText(
    "All of it for one click. No money, no commitment, unsubscribe any time.",
  );
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("each card holds its own form instead of the button (research R8)", async ({ page }) => {
    await page.goto("/opportunities");
    for (const [id, name] of PROJECTS) {
      const card = page.locator(`#project-${id}`);
      await expect(card.getByRole("button", { name: `I’m in – ${name}` })).toBeHidden();
      const form = card.locator('form[data-form="interest"]');
      await expect(form).toBeVisible();
      await expect(form).toHaveAccessibleName(name);
      await expect(form.locator('input[name="projectId"]')).toHaveValue(id);
      await expect(form.getByLabel("Name")).toBeVisible();
      await expect(form.getByLabel("Email")).toBeVisible();
    }
  });
});
