import { expect, test } from "@playwright/test";
import {
  FORMS_ENDPOINT,
  fillValidRequest,
  gotoContact,
  mockFormsEndpoint,
} from "./support/forms-endpoint";

// specs/006-site-restructure FR-CON-001…011, US1 AS4/AS5, against the
// mocked endpoint with the gate open (scripts/ensure-dev-server.mjs).
// Replaces 005's contact-form.spec.ts.
test.use({ timezoneId: "America/Asuncion" });

const form = (page: import("@playwright/test").Page) => page.locator('form[data-form="contact"]');
const send = (page: import("@playwright/test").Page) => form(page).locator("[data-form-send]");

test("a valid request is sent once with the contract fields; the success text replaces the form", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await gotoContact(page);
  await fillValidRequest(page);
  await page.locator("#contact-notes").fill("Mornings are best.");
  await send(page).click();

  const success = page.locator("[data-form-root='contact'] [data-form-success]");
  await expect(success).toBeVisible();
  await expect(success).toHaveText(
    "Thanks. We’ll be in touch within two working days to confirm a time.",
  );
  await expect(success).toBeFocused();
  await expect(form(page)).toBeHidden();
  await expect(page).toHaveURL(/\/contact\/?$/);

  expect(endpoint.posts).toHaveLength(1);
  const { contentType, body } = endpoint.posts[0];
  expect(contentType).toContain("application/json");
  // contracts/forms-endpoint.md: exactly these keys; no phone with video
  expect(Object.keys(body).sort()).toEqual(
    [
      "bestDays",
      "bestParts",
      "channel",
      "email",
      "form",
      "interest",
      "locale",
      "name",
      "notes",
      "page",
      "renderedAt",
      "timeZone",
      "website",
    ].sort(),
  );
  expect(body).toMatchObject({
    form: "contact",
    name: "Ana Pérez",
    email: "ana@example.com",
    interest: "buying",
    bestDays: ["mon", "wed"],
    bestParts: ["morning"],
    timeZone: "America/Asuncion",
    channel: "video",
    notes: "Mornings are best.",
    locale: "en",
    page: "/contact",
    website: "",
  });
  expect(typeof body.renderedAt).toBe("number");
});

test("with Phone or WhatsApp the number is asked for, required and sent", async ({ page }) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await gotoContact(page);
  const phone = page.locator("#contact-phone");
  await expect(phone).toBeHidden();

  await fillValidRequest(page);
  await form(page).getByRole("radio", { name: "WhatsApp" }).check();
  await expect(phone).toBeVisible();
  await expect(phone).toHaveAttribute("required", "");
  await expect(page.getByText("With country code, so we can reach you.")).toBeVisible();

  await form(page).getByRole("radio", { name: "Video" }).check();
  await expect(phone).toBeHidden();
  await expect(phone).not.toHaveAttribute("required", "");

  await form(page).getByRole("radio", { name: "Phone", exact: true }).check();
  await phone.fill("+595 981 123 456");
  await send(page).click();
  await expect(page.locator("[data-form-root='contact'] [data-form-success]")).toBeVisible();
  expect(endpoint.posts[0].body).toMatchObject({ channel: "phone", phone: "+595 981 123 456" });
});

test("Send shows a sending state and a second press sends nothing more (005 FR-UX-009)", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "hang");
  await gotoContact(page);
  await fillValidRequest(page);
  await expect(send(page)).toHaveText("Request a call");
  await send(page).click();
  await expect(send(page)).toHaveAttribute("aria-busy", "true");
  await expect(send(page)).toHaveText("Sending…");
  await expect(form(page).locator("[data-form-status]")).toHaveText("Sending…");
  await expect(send(page)).toBeEnabled();
  await send(page).click();
  await page.keyboard.press("Enter");
  expect(endpoint.posts).toHaveLength(1);
});

test("the visitor's time zone is detected and shown; it can be changed", async ({ page }) => {
  await gotoContact(page);
  await expect(page.locator("#contact-timeZone")).toHaveValue("America/Asuncion");
  await expect(page.locator("#contact-timeZone-line")).toHaveText(
    "Times shown in America/Asuncion",
  );
  await page.locator("#contact-timeZone").selectOption("Europe/Vienna");
  await expect(page.locator("#contact-timeZone-line")).toHaveText("Times shown in Europe/Vienna");
});

test("a zone the build's list lacks is added to the list and selected (research R10)", async ({
  page,
}) => {
  // Node's list has Asia/Calcutta, not Asia/Kolkata; Chromium itself reports the
  // old name, so the browser's answer is replaced with the new one here
  await page.addInitScript(() => {
    const original = Intl.DateTimeFormat.prototype.resolvedOptions;
    Intl.DateTimeFormat.prototype.resolvedOptions = function () {
      return { ...original.call(this), timeZone: "Asia/Kolkata" };
    };
  });
  await gotoContact(page);
  await expect(page.locator("#contact-timeZone")).toHaveValue("Asia/Kolkata");
  await expect(page.locator('#contact-timeZone option[value="Asia/Kolkata"]')).toHaveCount(1);
  await expect(page.locator("#contact-timeZone-line")).toHaveText("Times shown in Asia/Kolkata");
});

test("?interest= preselects on /contact with JavaScript; a page link without one preselects nothing", async ({
  page,
}) => {
  await gotoContact(page, "/contact?interest=press");
  await expect(form(page).getByRole("radio", { name: "Press" })).toBeChecked();
  await gotoContact(page, "/contact?interest=beef");
  await expect(form(page).locator('input[name="interest"]:checked')).toHaveCount(0);
});

test("the form has the visitor fields in FR-CON-001 order, each with a visible label or legend", async ({
  page,
}) => {
  await gotoContact(page);
  const names = await form(page)
    .locator("input:not([type=hidden]):not([name=website]), textarea, select")
    .evaluateAll((els) => [...new Set(els.map((el) => (el as HTMLInputElement).name))]);
  expect(names).toEqual([
    "name",
    "email",
    "interest",
    "bestDays",
    "bestParts",
    "timeZone",
    "channel",
    "phone",
    "notes",
  ]);
  for (const [id, label] of [
    ["contact-name", "Name"],
    ["contact-email", "Email"],
    ["contact-timeZone", "Time zone"],
    ["contact-notes", "Anything we should know? (optional)"],
  ]) {
    await expect(page.locator(`label[for="${id}"]`)).toHaveText(label);
    await expect(page.locator(`#${id}`)).not.toHaveAttribute("placeholder", /.+/);
  }
  await expect(
    page
      .getByRole("radiogroup", { name: "I’m interested in" })
      .or(page.getByRole("group", { name: "I’m interested in" })),
  ).toBeVisible();
  await expect(
    page.getByRole("group", { name: "Best times for you (shown in your time zone)" }),
  ).toBeVisible();
  await expect(page.getByRole("group", { name: "How you’d like to talk" })).toBeVisible();
  // the consent line without its link while Privacy isn't approved (FR-FORM-003)
  await expect(form(page).locator("[data-form-consent]")).toHaveText(
    "We use your details only to reply to you.",
  );
  await expect(form(page).locator("[data-form-consent] a")).toHaveCount(0);
});

test("email fields take no autocorrection; the phone is one tel field (FR-FORM-007)", async ({
  page,
}) => {
  await gotoContact(page);
  const email = page.locator("#contact-email");
  await expect(email).toHaveAttribute("type", "email");
  await expect(email).toHaveAttribute("autocapitalize", "none");
  await expect(email).toHaveAttribute("autocorrect", "off");
  await expect(email).toHaveAttribute("spellcheck", "false");
  await expect(form(page).locator('input[type="tel"]')).toHaveCount(1);
  await expect(form(page)).toHaveAccessibleName("Let’s talk.");
});

test("the notes field counts the characters that remain", async ({ page }) => {
  await gotoContact(page);
  const hint = page.locator("#contact-notes-remaining");
  await expect(hint).toHaveText("2000 characters left");
  await page.locator("#contact-notes").fill("Hello there");
  await expect(hint).toHaveText("1989 characters left");
});

test("the script wires the form: novalidate, renderedAt; it posts to the configured endpoint", async ({
  page,
}) => {
  const before = Date.now();
  await gotoContact(page);
  await expect(form(page)).toHaveAttribute("novalidate", "");
  await expect(form(page)).toHaveAttribute("action", FORMS_ENDPOINT);
  await expect(form(page)).toHaveAttribute("method", "post");
  const renderedAt = Number(await form(page).locator('input[name="renderedAt"]').inputValue());
  expect(renderedAt).toBeGreaterThanOrEqual(before);
});

test("the honeypot is out of the tab order and the accessibility tree", async ({ page }) => {
  await gotoContact(page);
  const honeypot = form(page).locator('input[name="website"]');
  await expect(honeypot).toHaveAttribute("tabindex", "-1");
  await expect(form(page).locator(".form-hp")).toHaveAttribute("aria-hidden", "true");
  expect(await honeypot.evaluate((el) => el.getBoundingClientRect().right)).toBeLessThan(0);
});
