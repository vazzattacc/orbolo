import { expect, test, type Page } from "@playwright/test";
import { mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-OPP-007, FR-IDEA-001, FR-FORM-*, US5 AS1/AS2.
const panel = (page: Page) => page.locator("dialog#panel-gathering");

async function ready(page: Page) {
  await page.goto("/opportunities");
  await page.locator("#panel-gathering form[data-form-ready]").waitFor({ state: "attached" });
}

async function apply(page: Page) {
  await page
    .locator('[data-section="gatherings"]')
    .getByRole("button", { name: "Apply for a seat" })
    .click();
  await expect(panel(page)).toBeVisible();
}

test("Apply for a seat opens the gathering panel: name, email, two gatherings, what they would bring", async ({
  page,
}) => {
  await ready(page);
  await apply(page);
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Apply for a seat");
  await expect(page.locator("#gathering-name")).toBeFocused();
  await expect(
    panel(page).getByRole("group", { name: "Which gathering" }).getByRole("radio"),
  ).toHaveCount(2);
  await expect(panel(page).getByRole("radio", { name: "Villa Weiss, April 2027" })).toBeVisible();
  await expect(panel(page).getByRole("radio", { name: "Paraguay, October 2027" })).toBeVisible();
  await expect(
    panel(page).getByLabel("What would you bring to the table? (one or two lines)"),
  ).toHaveAttribute("maxlength", "300");
  await expect(panel(page).locator("[data-form-send]")).toHaveText("Apply");
  // the deck's [TO COME] note is never shown
  await expect(page.locator('[data-section="gatherings"]')).not.toContainText("TO COME");
});

test("an application is sent with its gathering; the success replaces the form", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await ready(page);
  await apply(page);
  await page.locator("#gathering-name").fill("Ana Pérez");
  await page.locator("#gathering-email").fill("ana@example.com");
  await panel(page).getByRole("radio", { name: "Paraguay, October 2027" }).check();
  await page.locator("#gathering-bring").fill("Stories from a dairy cooperative.");
  await panel(page).locator("[data-form-send]").click();
  const success = panel(page).locator("[data-form-success]");
  await expect(success).toHaveText(
    "Thank you. Seats are few, so we read every application ourselves. We’ll be in touch.",
  );
  await expect(success).toBeFocused();
  expect(endpoint.posts[0].body).toMatchObject({
    form: "gathering",
    name: "Ana Pérez",
    email: "ana@example.com",
    gathering: "paraguay-2027-10",
    bring: "Stories from a dairy cooperative.",
    page: "/opportunities",
  });
});

test("an empty application lists every problem", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await ready(page);
  await apply(page);
  await panel(page).locator("[data-form-send]").click();
  await expect(panel(page).locator("[data-form-summary] li a")).toHaveText([
    "Enter your name",
    "Enter your email address",
    "Choose a gathering",
    "Tell us what you would bring",
  ]);
  expect(endpoint.posts).toHaveLength(0);
});

test("the idea box: a visible label, one line up to 280 characters, the thanks in place", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await page.goto("/opportunities");
  await page.locator('form[data-form="idea"][data-form-ready]').waitFor();
  const form = page.locator('form[data-form="idea"]');
  await expect(form).toHaveAccessibleName("Got an idea? One line is enough.");
  const field = form.getByLabel("Your idea");
  await expect(field).toBeVisible();
  await expect(field).toHaveAttribute("placeholder", "Your idea, in one line");
  await expect(field).toHaveAttribute("maxlength", "280");
  await expect(form.locator("input:not([type=hidden]):not([name=website])")).toHaveCount(1);

  await form.locator("[data-form-send]").click();
  await expect(page.locator("[data-form-root='idea'] [data-form-summary] li a")).toHaveText([
    "Write your idea",
  ]);
  await field.fill("Bees under the palms.");
  await form.locator("[data-form-send]").click();
  await expect(page.locator("[data-form-root='idea'] [data-form-success]")).toHaveText(
    "Thanks! Every idea gets read.",
  );
  expect(endpoint.posts[0].body).toMatchObject({ form: "idea", idea: "Bees under the palms." });
  expect(endpoint.posts[0].body).not.toHaveProperty("email");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the gathering form sits in its section; the idea box is a plain form", async ({ page }) => {
    await page.goto("/opportunities");
    const section = page.locator('[data-section="gatherings"]');
    await expect(section.getByRole("button", { name: "Apply for a seat" })).toBeHidden();
    const form = section.locator('form[data-form="gathering"]');
    await expect(form).toBeVisible();
    await expect(form).toHaveAccessibleName("Gatherings");
    await expect(form.getByRole("radio", { name: "Villa Weiss, April 2027" })).toBeVisible();
    await expect(page.locator('form[data-form="idea"]').getByLabel("Your idea")).toBeVisible();
  });
});
