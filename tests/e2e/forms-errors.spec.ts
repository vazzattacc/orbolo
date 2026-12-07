import { expect, test, type Page } from "@playwright/test";
import { fillValidRequest, gotoContact, mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-CON-011 / 005 FR-UX-002…008: a failed Send
// says exactly what to fix, moves focus, and loses nothing. Replaces 005's
// contact-form-errors.spec.ts.
const EMPTY = [
  ["name", "Enter your name"],
  ["email", "Enter your email address"],
  ["interest", "Choose what you’re interested in"],
  ["bestDays", "Choose at least one day"],
  ["bestParts", "Choose at least one time of day"],
  ["channel", "Choose how you’d like to talk"],
] as const;

const summary = (page: Page) => page.locator("[data-form-root='contact'] [data-form-summary]");
const send = (page: Page) => page.locator('form[data-form="contact"] [data-form-send]');

test("an empty Send lists every problem in field order, focuses the summary and sends nothing", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await gotoContact(page);
  await send(page).click();

  await expect(summary(page)).toBeVisible();
  await expect(summary(page)).toBeFocused();
  await expect(summary(page).getByRole("heading")).toHaveText("There is a problem");
  await expect(summary(page).locator("li a")).toHaveText(EMPTY.map(([, message]) => message));
  expect(
    await summary(page)
      .locator("li a")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
  ).toEqual(EMPTY.map(([field]) => `#contact-${field}`));
  await expect(page).toHaveTitle("Error: Request a Call · Orbolo");
  expect(endpoint.posts).toHaveLength(0);
});

test("each faulty field or group is exposed as invalid and tied to its message", async ({
  page,
}) => {
  await gotoContact(page);
  await send(page).click();
  for (const [field, message] of EMPTY) {
    const control = page.locator(`#contact-${field}`);
    await expect(control).toHaveAttribute("aria-invalid", "true");
    expect(((await control.getAttribute("aria-describedby")) ?? "").split(" ")).toContain(
      `contact-${field}-error`,
    );
    const error = page.locator(`#contact-${field}-error`);
    await expect(error).toHaveText(`Error: ${message}`);
    await expect(error.locator(".sr-only")).toHaveText("Error:");
  }
  // a field without a problem is untouched; a hint stays first
  await expect(page.locator("#contact-notes")).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#contact-notes")).toHaveAttribute(
    "aria-describedby",
    "contact-notes-remaining",
  );
});

test("phone: missing or too short with Phone chosen", async ({ page }) => {
  await gotoContact(page);
  await fillValidRequest(page);
  await page
    .locator('form[data-form="contact"]')
    .getByRole("radio", { name: "Phone", exact: true })
    .check();
  await send(page).click();
  await expect(summary(page).locator("li a")).toHaveText(["Enter a phone or WhatsApp number"]);
  await expect(page.locator("#contact-phone")).toHaveAttribute(
    "aria-describedby",
    "contact-phone-hint contact-phone-error",
  );
  await page.locator("#contact-phone").fill("+595 98");
  await send(page).click();
  await expect(summary(page).locator("li a")).toHaveText([
    "Enter the full number, with at least 6 digits",
  ]);
});

test("nothing typed is lost, and only the remaining problems are listed after a fix", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await gotoContact(page);
  await fillValidRequest(page);
  await page.locator("#contact-email").fill("ana-at-example");
  await page
    .locator('form[data-form="contact"]')
    .getByRole("checkbox", { name: "Morning (8–12)" })
    .uncheck();
  await page.locator("#contact-notes").fill("Mornings are best.");
  await send(page).click();

  const links = summary(page).locator("li a");
  await expect(links).toHaveText([
    "Enter an email address like name@example.com",
    "Choose at least one time of day",
  ]);
  await expect(page.locator("#contact-name")).toHaveValue("Ana Pérez");
  await expect(page.locator("#contact-notes")).toHaveValue("Mornings are best.");

  await page.locator("#contact-email").fill("ana@example.com");
  await send(page).click();
  await expect(links).toHaveText(["Choose at least one time of day"]);
  expect(endpoint.posts).toHaveLength(0);

  await page
    .locator('form[data-form="contact"]')
    .getByRole("checkbox", { name: "Evening (17–21)" })
    .check();
  await send(page).click();
  await expect(page.locator("[data-form-root='contact'] [data-form-success]")).toBeVisible();
  expect(endpoint.posts).toHaveLength(1);
});

test("field errors from the endpoint are shown the same way", async ({ page }) => {
  await mockFormsEndpoint(page, "fieldErrors", { fieldErrors: { email: "invalid" } });
  await gotoContact(page);
  await fillValidRequest(page);
  await send(page).click();
  await expect(summary(page)).toBeFocused();
  await expect(summary(page).locator("li a")).toHaveText([
    "Enter an email address like name@example.com",
  ]);
  await expect(page.locator("#contact-email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#contact-name")).toHaveValue("Ana Pérez");
  await expect(send(page)).not.toHaveAttribute("aria-busy", "true");
});

test("a summary link moves focus to its field without a smooth scroll; the field is not under the menu", async ({
  page,
}) => {
  await gotoContact(page);
  await send(page).click();
  await expect(summary(page)).toBeFocused();

  const below = async (selector: string) => {
    const navBottom = await page
      .locator("[data-nav]")
      .evaluate((nav) =>
        nav.classList.contains("is-hidden") ? 0 : nav.getBoundingClientRect().bottom,
      );
    const top = await page.locator(selector).evaluate((el) => el.getBoundingClientRect().top);
    expect(top, `${selector} sits below the menu`).toBeGreaterThanOrEqual(navBottom);
  };
  await below("[data-form-root='contact'] [data-form-summary]");

  for (const [href, target] of [
    ["#contact-channel", "#contact-channel-first"],
    ["#contact-bestDays", "#contact-bestDays-first"],
    ["#contact-interest", "#contact-interest-first"],
    ["#contact-name", "#contact-name"],
  ]) {
    await summary(page).locator(`a[href="${href}"]`).click();
    await expect(page.locator(target)).toBeFocused({ timeout: 500 });
    await page.waitForTimeout(250);
    await below(target);
    await expect(page).not.toHaveURL(/#contact-/);
  }
});

test("after a failed Send, leaving a corrected field clears its error", async ({ page }) => {
  await gotoContact(page);
  await send(page).click();
  await expect(page.locator("#contact-name-error")).toBeVisible();
  await page.locator("#contact-name").fill("Ana Pérez");
  await page.locator("#contact-email").focus();
  await expect(page.locator("#contact-name-error")).toHaveCount(0);
  await expect(summary(page).locator("li a")).toHaveCount(EMPTY.length - 1);
});

test("validation waits for Send: typing alone shows no error", async ({ page }) => {
  await gotoContact(page);
  await page.locator("#contact-email").fill("not-an-email");
  await page.locator("#contact-name").focus();
  await expect(page.locator("[data-form-error]")).toHaveCount(0);
  await expect(summary(page)).toBeHidden();
});

// A message above the pointer disappears when its field is corrected. If that
// happened between press and release, the page would shift and the click
// would land elsewhere. The re-check waits for the press to finish.
test("correcting a field and then clicking further down still hits what was clicked", async ({
  page,
}) => {
  await gotoContact(page);
  await send(page).click();
  await expect(page.locator("#contact-email-error")).toBeVisible();
  await page.locator("#contact-name").fill("Ana Pérez");
  await page.locator("#contact-email").fill("ana@example.com");
  const press = page.locator('form[data-form="contact"]').getByRole("radio", { name: "Press" });
  await press.click();
  await expect(press).toBeChecked();
  await expect(page.locator("#contact-email-error")).toHaveCount(0);
});
