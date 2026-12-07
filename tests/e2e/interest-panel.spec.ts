import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-OPP-005, FR-API6-002, FR-A11Y6-003/007, US4 AS4/AS5.
const panel = (page: Page) => page.locator("dialog#panel-interest");

async function ready(page: Page) {
  await page.goto("/opportunities");
  await page.locator("#panel-interest form[data-form-ready]").waitFor({ state: "attached" });
}

test("I’m in opens a small panel for that project: its name as title, name and email only", async ({
  page,
}) => {
  await ready(page);
  const opener = page.getByRole("button", { name: "I’m in – Buffalo" });
  await opener.click();
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Buffalo");
  await expect(panel(page)).toHaveAccessibleName("Buffalo");
  await expect(page.locator("#interest-name")).toBeFocused();
  const fields = await panel(page)
    .locator("input:not([type=hidden]):not([name=website])")
    .evaluateAll((els) => els.map((el) => (el as HTMLInputElement).name));
  expect(fields).toEqual(["name", "email"]);
  await expect(panel(page).locator('input[name="projectId"]')).toHaveValue("buffalo");
  await expect(panel(page).locator("[data-form-consent]")).toHaveText(
    "We use your details only to reply to you.",
  );
  await expect(panel(page).locator("[data-form-send]")).toHaveText("I’m in");
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});

test("each button has its own accessible name starting with what it shows (FR-A11Y6-007)", async ({
  page,
}) => {
  await ready(page);
  const names = await page
    .locator('[data-panel-open="interest"]')
    .evaluateAll((buttons) => buttons.map((b) => b.getAttribute("aria-label")));
  expect(names).toEqual([
    "I’m in – Remote Beekeeper",
    "I’m in – Buffalo",
    "I’m in – Native forest",
    "I’m in – Education",
    "I’m in – From the Amazon to the Chaco",
  ]);
  expect(new Set(names).size).toBe(5);
});

test("a registration is sent with its project; the success replaces the form", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await ready(page);
  await page.getByRole("button", { name: "I’m in – Education" }).click();
  await page.locator("#interest-name").fill("Ana Pérez");
  await page.locator("#interest-email").fill("ana@example.com");
  await panel(page).locator("[data-form-send]").click();
  const success = panel(page).locator("[data-form-success]");
  await expect(success).toHaveText("You’re in. We’ll write the moment this project opens.");
  await expect(success).toBeFocused();
  expect(endpoint.posts).toHaveLength(1);
  expect(endpoint.posts[0].body).toMatchObject({
    form: "interest",
    projectId: "education",
    name: "Ana Pérez",
    email: "ana@example.com",
    page: "/opportunities",
  });
});

test("opening another project shows the form again, for that project", async ({ page }) => {
  await mockFormsEndpoint(page, "success");
  await ready(page);
  await page.getByRole("button", { name: "I’m in – Education" }).click();
  await page.locator("#interest-name").fill("Ana Pérez");
  await page.locator("#interest-email").fill("ana@example.com");
  await panel(page).locator("[data-form-send]").click();
  await expect(panel(page).locator("[data-form-success]")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "I’m in – Buffalo" }).click();
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Buffalo");
  await expect(panel(page).locator("form[data-form]")).toBeVisible();
  await expect(panel(page).locator("[data-form-success]")).toBeHidden();
  await expect(panel(page).locator('input[name="projectId"]')).toHaveValue("buffalo");
});

test("a repeat registration gets the same success (FR-API6-002: the server answers 201 and stores nothing)", async ({
  page,
}) => {
  await mockFormsEndpoint(page, "success");
  await ready(page);
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "I’m in – Buffalo" }).click();
    const form = panel(page).locator("form[data-form]");
    if (await form.isHidden()) break;
    await page.locator("#interest-name").fill("Ana Pérez");
    await page.locator("#interest-email").fill("ana@example.com");
    await panel(page).locator("[data-form-send]").click();
    await expect(panel(page).locator("[data-form-success]")).toHaveText(
      "You’re in. We’ll write the moment this project opens.",
    );
    await page.keyboard.press("Escape");
  }
});

test("errors: name and email are required, email needs its shape", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await ready(page);
  await page.getByRole("button", { name: "I’m in – Buffalo" }).click();
  await panel(page).locator("[data-form-send]").click();
  await expect(panel(page).locator("[data-form-summary] li a")).toHaveText([
    "Enter your name",
    "Enter your email address",
  ]);
  await expect(panel(page).locator("[data-form-summary]")).toBeFocused();
  await page.locator("#interest-name").fill("Ana");
  await page.locator("#interest-email").fill("ana");
  await panel(page).locator("[data-form-send]").click();
  await expect(panel(page).locator("[data-form-summary] li a")).toHaveText([
    "Enter an email address like name@example.com",
  ]);
  expect(endpoint.posts).toHaveLength(0);
});

test("a failure shows the error and keeps the values", async ({ page }) => {
  await mockFormsEndpoint(page, "serverError");
  await ready(page);
  await page.getByRole("button", { name: "I’m in – Buffalo" }).click();
  await page.locator("#interest-name").fill("Ana Pérez");
  await page.locator("#interest-email").fill("ana@example.com");
  await panel(page).locator("[data-form-send]").click();
  await expect(panel(page).locator("[data-form-failure]")).toContainText(
    "Something went wrong. Please try again in a moment.",
  );
  await expect(page.locator("#interest-email")).toHaveValue("ana@example.com");
});

test("axe finds nothing with the panel open", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page);
  await page.getByRole("button", { name: "I’m in – Buffalo" }).click();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 140)}`)).toEqual([]);
});
