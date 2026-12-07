import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-MKT-001…004, FR-ORD-003, US3 AS1/AS2.
test.beforeEach(async ({ page }) => {
  await page.goto("/markets");
});

test("the sections come in deck order", async ({ page }) => {
  expect(
    await page
      .locator("main [data-section]")
      .evaluateAll((s) => s.map((e) => e.getAttribute("data-section"))),
  ).toEqual(["hero", "products", "possible", "why", "order", "closing"]);
});

test("five product tiles as text, none of them a link (FR-MKT-004)", async ({ page }) => {
  const tiles = page.locator('[data-section="products"] li');
  expect(await tiles.allTextContents()).toEqual([
    "Beef",
    "Tallow, in high demand right now",
    "Leather and hides",
    "Horn, bone and meat meal",
    "Something else from Paraguay? Ask us.",
  ]);
  await expect(page.locator('[data-section="products"] a')).toHaveCount(0);
  await expect(page.locator('[data-section="products"] img')).toHaveCount(0);
});

test("ordering is an ordered list of four steps", async ({ page }) => {
  const steps = page.locator('[data-section="order"] ol > li');
  await expect(steps).toHaveCount(4);
  await expect(steps.first()).toContainText("Fill in the order form. It takes about ten minutes.");
});

test("the section titles of FR-GEN6-008 are visible headings", async ({ page }) => {
  for (const heading of [
    "What we supply",
    "Already possible",
    "Why buy through us",
    "How ordering works",
  ]) {
    await expect(page.getByRole("heading", { name: heading, level: 2 })).toBeVisible();
  }
});

test("no Request a quote button while the order form isn't published; the text around it stays", async ({
  page,
}) => {
  await expect(page.getByRole("link", { name: "Request a quote" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Request a quote" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Your direct line to Paraguay’s food and fibre.",
  );
  await expect(page.locator('[data-section="closing"]')).toContainText(
    "Send us your specification. We’ll take it from there.",
  );
  await expect(page.locator('a[href*="/markets/order"]')).toHaveCount(0);
});

test("the closing links Capital, the only link between Markets and Capital (FR-MKT-003)", async ({
  page,
}) => {
  const closing = page.locator('[data-section="closing"]');
  await expect(closing).toContainText("Want to own the herd behind the beef?");
  await expect(closing.getByRole("link", { name: "Capital" })).toHaveAttribute("href", "/capital");
  await expect(page.locator('main a[href="/capital"]')).toHaveCount(1);
});

test("the order page doesn't exist and isn't in the sitemap (FR-ORD-003)", async ({ request }) => {
  expect((await request.get("/markets/order")).status()).toBe(404);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/markets/order");
});
