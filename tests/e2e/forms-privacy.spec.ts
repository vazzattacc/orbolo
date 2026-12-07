import { expect, test, type Page, type Request } from "@playwright/test";
import {
  FORMS_ENDPOINT,
  fillValidRequest,
  gotoContact,
  mockFormsEndpoint,
} from "./support/forms-endpoint";

// specs/006-site-restructure FR-FORM-001, SC-007 (005 FR-AN5-002 kept): no
// cookie, no storage, no request except the site, the endpoint and the
// site-wide Plausible script; nothing typed reaches anyone else.
const ALLOWED_HOSTS = [new URL(FORMS_ENDPOINT).host, "plausible.io"];
const SECRET = {
  name: "Zebulon Quillfeather",
  email: "zebulon.quillfeather@example.com",
  notes: "Unmistakable note about forty heifers.",
};

function watch(page: Page) {
  const requests: Request[] = [];
  page.on("request", (request) => requests.push(request));
  return requests;
}

async function expectPrivate(page: Page, requests: Request[]) {
  const site = new URL(page.url()).host;
  for (const request of requests) {
    const url = new URL(request.url());
    if (url.protocol === "data:" || url.protocol === "blob:") continue;
    expect([site, ...ALLOWED_HOSTS], `unexpected request to ${url.host}`).toContain(url.host);
    if (url.host === new URL(FORMS_ENDPOINT).host) continue;
    const haystack = decodeURIComponent(request.url()) + (request.postData() ?? "");
    for (const value of Object.values(SECRET))
      expect(haystack, `${url.host} received a form value`).not.toContain(value);
  }
  expect(await page.context().cookies()).toEqual([]);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
  await expect(page.locator("iframe")).toHaveCount(0);
}

async function fillSecrets(page: Page) {
  await fillValidRequest(page);
  await page.locator("#contact-name").fill(SECRET.name);
  await page.locator("#contact-email").fill(SECRET.email);
  await page.locator("#contact-notes").fill(SECRET.notes);
}

for (const behaviour of ["success", "serverError"] as const) {
  test(`a ${behaviour === "success" ? "successful" : "failed"} send sets no cookie, uses no storage and leaks nothing`, async ({
    page,
  }) => {
    const requests = watch(page);
    const endpoint = await mockFormsEndpoint(page, behaviour);
    await gotoContact(page);
    await fillSecrets(page);
    await page.locator('form[data-form="contact"] [data-form-send]').click();
    await expect(
      page.locator(
        behaviour === "success"
          ? "[data-form-root='contact'] [data-form-success]"
          : 'form[data-form="contact"] [data-form-failure]',
      ),
    ).toBeVisible();
    expect(endpoint.posts).toHaveLength(1);
    await expectPrivate(page, requests);
    // nothing in the URL
    expect(new URL(page.url()).search).toBe("");
  });
}

for (const path of ["/contact/thanks", "/contact/error"]) {
  test(`${path}: no cookie, no storage, no third party, not indexed`, async ({ page }) => {
    const requests = watch(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectPrivate(page, requests);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  });
}

test("the form script makes no analytics call of its own", async ({ page }) => {
  const plausible: Request[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).host === "plausible.io") plausible.push(request);
  });
  await mockFormsEndpoint(page, "serverError");
  await gotoContact(page);
  await page.waitForLoadState("networkidle");
  const before = plausible.length;
  await fillSecrets(page);
  await page.locator('form[data-form="contact"] [data-form-send]').click();
  await expect(page.locator('form[data-form="contact"] [data-form-failure]')).toBeVisible();
  expect(plausible.length).toBe(before);
});
