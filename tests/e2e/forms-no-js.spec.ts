import { expect, test } from "@playwright/test";
import { FORMS_ENDPOINT, mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-CON-010, FR-FORM-001, US1 AS6: with
// JavaScript off the form is an ordinary form. The browser checks it, the
// endpoint redirects, and the visitor lands on the thanks or failure page.
// Without JavaScript nothing is preselected (delta 2026-11-25).
test.use({ javaScriptEnabled: false });

async function fill(page: import("@playwright/test").Page) {
  const form = page.locator('form[data-form="contact"]');
  await page.locator("#contact-name").fill("Ana Pérez");
  await page.locator("#contact-email").fill("ana@example.com");
  await form.getByRole("radio", { name: "Buying", exact: true }).check();
  await form.getByRole("checkbox", { name: "Monday" }).check();
  await form.getByRole("checkbox", { name: "Friday" }).check();
  await form.getByRole("checkbox", { name: "Afternoon (12–17)" }).check();
  await form.getByRole("radio", { name: "Video", exact: true }).check();
}

test("the browser's own checks are in place", async ({ page }) => {
  await page.goto("/contact");
  const form = page.locator('form[data-form="contact"]');
  await expect(form).toHaveAttribute("method", "post");
  await expect(form).toHaveAttribute("action", FORMS_ENDPOINT);
  await expect(form).not.toHaveAttribute("novalidate", "");
  await expect(page.locator("#contact-name")).toHaveAttribute("required", "");
  await expect(page.locator("#contact-name")).toHaveAttribute("maxlength", "120");
  await expect(page.locator("#contact-email")).toHaveAttribute("maxlength", "254");
  await expect(page.locator("#contact-phone")).toHaveAttribute("maxlength", "40");
  await expect(page.locator("#contact-notes")).toHaveAttribute("maxlength", "2000");
  await expect(page.locator('input[name="interest"]').first()).toHaveAttribute("required", "");
  await expect(page.locator('input[name="channel"]').first()).toHaveAttribute("required", "");
  await expect(page.locator("#contact-timeZone")).toHaveValue("UTC");
});

test("a link with ?interest= preselects nothing without JavaScript", async ({ page }) => {
  await page.goto("/contact?interest=remote-rancher");
  await expect(page.locator('input[name="interest"]:checked')).toHaveCount(0);
});

test("the phone field appears with Phone or WhatsApp, by CSS alone", async ({ page }) => {
  await page.goto("/contact");
  const form = page.locator('form[data-form="contact"]');
  await expect(page.locator("#contact-phone")).toBeHidden();
  await form.getByRole("radio", { name: "WhatsApp" }).check();
  await expect(page.locator("#contact-phone")).toBeVisible();
  await form.getByRole("radio", { name: "Video" }).check();
  await expect(page.locator("#contact-phone")).toBeHidden();
});

test("a valid native post lands on the thanks page", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await page.goto("/contact");
  await fill(page);
  await page.locator('form[data-form="contact"] [data-form-send]').click();

  await expect(page).toHaveURL(/\/contact\/thanks\/?$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you");
  await expect(
    page
      .locator("main")
      .getByText("Thanks. We’ll be in touch within two working days to confirm a time."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  expect(endpoint.posts).toHaveLength(1);
  expect(endpoint.posts[0].contentType).toContain("application/x-www-form-urlencoded");
  expect(endpoint.posts[0].body).toMatchObject({
    form: "contact",
    name: "Ana Pérez",
    interest: "buying",
    bestDays: ["mon", "fri"],
    bestParts: "afternoon",
    timeZone: "UTC",
    channel: "video",
    locale: "en",
    page: "/contact",
    renderedAt: "",
    website: "",
  });
});

test("when the endpoint fails, the failure page offers the email and a way back", async ({
  page,
}) => {
  await mockFormsEndpoint(page, "serverError");
  await page.goto("/contact");
  await fill(page);
  await page.locator('form[data-form="contact"] [data-form-send]').click();

  await expect(page).toHaveURL(/\/contact\/error\/?$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Message not sent");
  await expect(
    page.locator("main").getByText("Something went wrong. Please try again in a moment."),
  ).toBeVisible();
  await expect(page.locator('main a[href="mailto:contact@example.com"]')).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to the form" })).toHaveAttribute(
    "href",
    "/contact",
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("Request a call links lead to /contact", async ({ page }) => {
  await page.goto("/capital");
  await page
    .locator('[data-section="hero"]')
    .getByRole("link", { name: "Request my 15-minute call" })
    .click();
  await expect(page).toHaveURL(/\/contact\?interest=remote-rancher$/);
  await expect(page.locator('form[data-form="contact"]')).toBeVisible();
});
