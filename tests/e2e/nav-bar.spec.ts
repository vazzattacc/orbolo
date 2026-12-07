import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-NAV6-001…004, US2 AS1.
const PAGES = ["/", "/capital", "/markets", "/opportunities", "/about", "/media", "/contact"];
const LINKS = [
  ["Capital", "/capital"],
  ["Markets", "/markets"],
  ["Opportunities", "/opportunities"],
  ["About us", "/about"],
] as const;

for (const path of PAGES) {
  test(`${path}: the menu shows exactly Capital, Markets, Opportunities, About us and Request a call`, async ({
    page,
  }) => {
    await page.goto(path);
    const nav = page.getByRole("navigation", { name: "Primary" });
    const names = await nav
      .getByRole("link")
      .evaluateAll((links) =>
        links.map((a) => a.getAttribute("aria-label") ?? a.textContent?.trim()),
      );
    expect(names).toEqual([
      "Capital",
      "Markets",
      "Opportunities",
      "Orbolo home",
      "About us",
      "Request a call",
    ]);
    for (const [name, href] of LINKS) {
      await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    // no Home text link, and no language switch while no page exists in Spanish
    await expect(nav.getByRole("link", { name: "Home", exact: true })).toHaveCount(0);
    await expect(nav.getByRole("group", { name: "Language" })).toHaveCount(0);
  });
}

test("the logo links Home and the current page is marked", async ({ page }) => {
  await page.goto("/markets");
  const nav = page.getByRole("navigation", { name: "Primary" });
  await expect(nav.getByRole("link", { name: "Orbolo home" })).toHaveAttribute("href", "/");
  await expect(nav.getByRole("link", { name: "Markets", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(nav.getByRole("link", { name: "Capital", exact: true })).not.toHaveAttribute(
    "aria-current",
  );
});

test("Request a call is a real link to /contact that the panel script can take over", async ({
  page,
}) => {
  await page.goto("/");
  const call = page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Request a call" });
  await expect(call).toHaveAttribute("href", "/contact");
  await expect(call).toHaveAttribute("data-panel-open", "call");
});

test("menu links navigate to their pages", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  for (const [name, href] of LINKS) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${href}/?$`));
  }
});

for (const width of [360, 390, 768, 1024, 1440]) {
  test(`every menu link is visible and at least 44px tall at ${width}px (no hamburger)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const links = page.getByRole("navigation", { name: "Primary" }).getByRole("link");
    await expect(links).toHaveCount(6);
    for (const link of await links.all()) {
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(43);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    }
  });
}
