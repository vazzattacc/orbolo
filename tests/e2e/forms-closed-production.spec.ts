import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-GATE6-001, SC-009. Runs only in the
// `production-build` project, against a real `astro build` made without the
// endpoint (scripts/ensure-production-preview.mjs): what visitors get until
// the endpoint and the privacy approval exist. The forms are shown and send
// nothing. Replaces 005's contact-gate-production.spec.ts.
async function fill(page: import("@playwright/test").Page, prefix: string) {
  const form = page.locator(`form:has(#${prefix}-name)`);
  await page.locator(`#${prefix}-name`).fill("Ana Pérez");
  await page.locator(`#${prefix}-email`).fill("ana@example.com");
  await form.getByRole("radio", { name: "Buying", exact: true }).check();
  await form.getByRole("checkbox", { name: "Monday" }).check();
  await form.getByRole("checkbox", { name: "Morning (8–12)" }).check();
  await form.getByRole("radio", { name: "Video", exact: true }).check();
}

function watch(page: import("@playwright/test").Page) {
  const sent: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (request.method() !== "GET" || url.search.includes("name="))
      sent.push(`${request.method()} ${request.url()}`);
  });
  return sent;
}

test("/contact: the form is shown; a valid send makes no request and shows nothing new", async ({
  page,
}) => {
  const sent = watch(page);
  await page.goto("/contact");
  const form = page.locator('form[data-form="contact"]');
  await expect(form).toBeVisible();
  await expect(form).toHaveAttribute("data-form-gate", "closed");
  await expect(form).toHaveAttribute("method", "dialog");
  await expect(form).not.toHaveAttribute("action");
  await page.locator("form[data-form-ready]").first().waitFor();

  await fill(page, "contact");
  await form.locator("[data-form-send]").click();
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  await expect(page).toHaveURL(/\/contact\/?$/);
  await expect(page.locator("[data-form-root='contact'] [data-form-success]")).toBeHidden();
  await expect(form.locator("[data-form-failure]")).toBeHidden();
  await expect(form.locator("[data-form-send]")).toHaveText("Request a call");
  await expect(page.locator("#contact-name")).toHaveValue("Ana Pérez");
  await expect(page).toHaveTitle("Request a Call · Orbolo");
  // an invalid send still shows its errors
  await page.locator("#contact-email").fill("x");
  await form.locator("[data-form-send]").click();
  await expect(page.locator("[data-form-root='contact'] [data-form-summary]")).toBeFocused();
});

test("the panel: a valid send makes no request and the panel stays open", async ({ page }) => {
  const sent = watch(page);
  await page.goto("/capital");
  await page.locator("#panel-call form[data-form-ready]").waitFor({ state: "attached" });
  await page.locator('[data-section="hero"] a[data-panel-open="call"]').click();
  const panel = page.locator("dialog#panel-call");
  await expect(panel).toBeVisible();
  await fill(page, "call");
  await panel.locator("[data-form-send]").click();
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  await expect(panel).toBeVisible();
  await expect(panel.locator("[data-form-success]")).toBeHidden();
  await expect(page.locator("#call-name")).toHaveValue("Ana Pérez");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("a valid send makes no request and keeps the page, values and URL", async ({ page }) => {
    const sent = watch(page);
    await page.goto("/contact");
    await fill(page, "contact");
    await page.locator('form[data-form="contact"] [data-form-send]').click();
    await page.waitForTimeout(500);
    expect(sent).toEqual([]);
    await expect(page).toHaveURL(/\/contact\/?$/);
    await expect(page.locator("#contact-name")).toHaveValue("Ana Pérez");
  });
});

for (const path of ["/contact/thanks", "/contact/error"]) {
  test(`${path} is not built while the forms don't send`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(404);
  });
}

test("nothing is stored and no cookie is set", async ({ page, context }) => {
  await page.goto("/contact");
  await fill(page, "contact");
  await page.locator('form[data-form="contact"] [data-form-send]').click();
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
});

test("the sitemap lists none of the result pages", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("https://orbolo.com/contact");
  expect(xml).not.toContain("/contact/thanks");
  expect(xml).not.toContain("/contact/error");
});

test("Opportunities: no counts are requested and every card shows the fallback (FR-OPP-004)", async ({
  page,
  baseURL,
}) => {
  const site = new URL(baseURL!).host;
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).host !== site) requests.push(request.url());
  });
  await page.goto("/opportunities");
  await page.waitForTimeout(500);
  expect(requests.filter((url) => !url.includes("plausible.io"))).toEqual([]);
  await expect(page.locator("[data-section='projects']")).not.toHaveAttribute("data-counts-url");
  for (const line of await page.locator("[data-counter]").all())
    await expect(line).toHaveText("Be one of the first.");
});

test("Opportunities: an I’m in registration sends nothing and the panel stays open", async ({
  page,
}) => {
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") sent.push(request.url());
  });
  await page.goto("/opportunities");
  await page.locator("#panel-interest form[data-form-ready]").waitFor({ state: "attached" });
  await page.getByRole("button", { name: "I’m in – Buffalo" }).click();
  await page.locator("#interest-name").fill("Ana Pérez");
  await page.locator("#interest-email").fill("ana@example.com");
  await page.locator("dialog#panel-interest [data-form-send]").click();
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  await expect(page.locator("dialog#panel-interest")).toBeVisible();
  await expect(page.locator("dialog#panel-interest [data-form-success]")).toBeHidden();
});

test("the footer newsletter is shown and a valid address sends nothing (FR-NEWS-001)", async ({
  page,
}) => {
  const sent = watch(page);
  await page.goto("/about");
  const form = page.locator('footer form[data-form="newsletter"]');
  await expect(form).toBeVisible();
  await expect(form).toHaveAttribute("method", "dialog");
  await page.locator('footer form[data-form="newsletter"][data-form-ready]').waitFor();
  await form.getByLabel("Email").fill("ana@example.com");
  await form.locator("[data-form-send]").click();
  await page.waitForTimeout(500);
  expect(sent.filter((url) => !url.includes("plausible.io"))).toEqual([]);
  await expect(page.locator("footer [data-form-success]")).toBeHidden();
});
