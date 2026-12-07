import { expect, test, type Page } from "@playwright/test";
import { fillValidRequest, gotoContact, mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-FORM-005, FR-CON-011: every failure, timeout
// or rate limit shows forms.error, keeps the values and offers the team
// email. Replaces 005's contact-form-failure.spec.ts.
const ERROR = "Something went wrong. Please try again in a moment.";
// the dev preview's reserved fallback address; the real one is OQ-006-C2
const PREVIEW_EMAIL = "contact@example.com";
const send = (page: Page) => page.locator('form[data-form="contact"] [data-form-send]');

async function expectFailure(page: Page) {
  const failure = page.locator('form[data-form="contact"] [data-form-failure]');
  await expect(failure).toBeVisible();
  await expect(failure).toContainText(ERROR);
  await expect(failure.locator(`a[href="mailto:${PREVIEW_EMAIL}"]`)).toHaveText(PREVIEW_EMAIL);
  await expect(page.locator('form[data-form="contact"] [data-form-status]')).toContainText(ERROR);
  await expect(page.locator("#contact-name")).toHaveValue("Ana Pérez");
  await expect(page.locator("#contact-email")).toHaveValue("ana@example.com");
  await expect(page).toHaveURL(/\/contact\/?$/);
  await expect(send(page)).not.toHaveAttribute("aria-busy", "true");
  await expect(send(page)).toHaveText("Request a call");
}

for (const behaviour of ["serverError", "networkError", "rateLimited"] as const) {
  test(`${behaviour}: the error message, the email fallback, every value kept`, async ({
    page,
  }) => {
    await mockFormsEndpoint(page, behaviour);
    await gotoContact(page);
    await fillValidRequest(page);
    await send(page).click();
    await expectFailure(page);
  });
}

test("no answer within 15 seconds is a failure", async ({ page }) => {
  await page.clock.install();
  const endpoint = await mockFormsEndpoint(page, "hang");
  await gotoContact(page);
  await fillValidRequest(page);
  await send(page).click();
  await expect(send(page)).toHaveAttribute("aria-busy", "true");
  await page.clock.fastForward(14_000);
  await expect(page.locator('form[data-form="contact"] [data-form-failure]')).toBeHidden();
  await page.clock.fastForward(1_500);
  await expectFailure(page);
  expect(endpoint.posts).toHaveLength(1);
});

test("after a failure, a second Send goes out and can succeed", async ({ page }) => {
  let status = 500;
  const posts: unknown[] = [];
  await page.route("https://contact-endpoint.orbolo.test/**", async (route) => {
    const origin = route.request().headers()["origin"] ?? "*";
    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (route.request().method() === "OPTIONS")
      return route.fulfill({ status: 204, headers: cors });
    posts.push(route.request().postDataJSON());
    return route.fulfill({ status, headers: cors, body: "{}" });
  });
  await gotoContact(page);
  await fillValidRequest(page);
  await send(page).click();
  await expect(page.locator('form[data-form="contact"] [data-form-failure]')).toBeVisible();
  status = 201;
  await send(page).click();
  await expect(page.locator("[data-form-root='contact'] [data-form-success]")).toBeVisible();
  expect(posts).toHaveLength(2);
});

test("an endpoint error code this page doesn't know is a generic failure", async ({ page }) => {
  await mockFormsEndpoint(page, "fieldErrors", { fieldErrors: { email: "blocklisted" } });
  await gotoContact(page);
  await fillValidRequest(page);
  await send(page).click();
  await expect(page.locator('form[data-form="contact"] [data-form-failure]')).toContainText(ERROR);
  await expect(page.locator("[data-form-root='contact'] [data-form-summary]")).toBeHidden();
});
