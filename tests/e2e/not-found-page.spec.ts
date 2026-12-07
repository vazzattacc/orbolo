import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-404-6-001 (spec 003 FR-404-001…004 kept)

test("requesting a non-existent path returns a real 404 status", async ({ page }) => {
  const response = await page.goto("/this-does-not-exist");
  expect(response?.status()).toBe(404);
});

test("the 404 page shows the deck's copy, the menu and a button home", async ({ page }) => {
  await page.goto("/this-does-not-exist");

  await expect(page).toHaveTitle("Page Not Found · Orbolo");
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This one wandered off the pasture.",
  );
  await expect(
    page.getByText("The page you’re looking for isn’t here. Let’s get you back to the herd."),
  ).toBeVisible();
  const home = page.getByRole("link", { name: "Back to home" });
  await expect(home).toHaveAttribute("href", "/");
  await expect(home).toHaveClass(/\bbtn\b/);
});

test("the 404 page is marked noindex, has no description and is not in the sitemap", async ({
  page,
  request,
}) => {
  await page.goto("/this-does-not-exist");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator('meta[name="description"]')).toHaveCount(0);

  const body = await (await request.get("/sitemap.xml")).text();
  expect(body).not.toContain("/404");
});

test("the button returns home", async ({ page }) => {
  await page.goto("/this-does-not-exist");
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL(/\/$/);
});
