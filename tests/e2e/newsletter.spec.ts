import { expect, test } from "@playwright/test";
import { mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-NEWS-001/002, FR-FOOT-001, US6 AS3.
const form = (page: import("@playwright/test").Page) =>
  page.locator('footer form[data-form="newsletter"]');

test("once per page, in the footer, with a visible label and its own name", async ({ page }) => {
  for (const path of [
    "/",
    "/capital",
    "/markets",
    "/opportunities",
    "/about",
    "/media",
    "/contact",
    "/404",
  ]) {
    await page.goto(path);
    await expect(page.locator('form[data-form="newsletter"]'), path).toHaveCount(1);
    await expect(form(page)).toHaveAccessibleName("Newsletter");
    await expect(form(page).getByLabel("Email")).toBeVisible();
    await expect(form(page).locator("[data-form-send]")).toHaveText("Subscribe");
    await expect(page.locator("footer")).toContainText("News from the ranch, a few times a year.");
  }
});

test("a valid address is sent; the deck's thanks replaces the form", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await page.goto("/about");
  await page.locator('footer form[data-form="newsletter"][data-form-ready]').waitFor();
  await form(page).getByLabel("Email").fill("ana@example.com");
  await form(page).locator("[data-form-send]").click();
  const success = page.locator("footer [data-form-root='newsletter'] [data-form-success]");
  await expect(success).toHaveText("Thanks. The next news from the ranch is on its way.");
  await expect(success).toBeFocused();
  expect(endpoint.posts).toHaveLength(1);
  expect(endpoint.posts[0].body).toMatchObject({
    form: "newsletter",
    email: "ana@example.com",
    page: "/about",
  });
});

test("a wrong address shows its error and sends nothing", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await page.goto("/");
  await page.locator('footer form[data-form="newsletter"][data-form-ready]').waitFor();
  await form(page).getByLabel("Email").fill("ana");
  await form(page).locator("[data-form-send]").click();
  await expect(
    page.locator("footer [data-form-root='newsletter'] [data-form-summary] li a"),
  ).toHaveText(["Enter an email address like name@example.com"]);
  expect(endpoint.posts).toHaveLength(0);
});

test("on /contact it works beside the contact form, each on its own", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await page.goto("/contact");
  await page.locator('footer form[data-form="newsletter"][data-form-ready]').waitFor();
  await form(page).getByLabel("Email").fill("ana@example.com");
  await form(page).locator("[data-form-send]").click();
  await expect(page.locator("footer [data-form-success]")).toBeVisible();
  await expect(page.locator('form[data-form="contact"]')).toBeVisible();
  expect(endpoint.posts.map((p) => p.body.form)).toEqual(["newsletter"]);
});
