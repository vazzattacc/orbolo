import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-FOOT-001…003; spec 003 FR-LEG-* (legal gate) kept.
const PAGES = ["/", "/capital", "/markets", "/opportunities", "/about", "/media", "/contact"];

for (const path of PAGES) {
  test(`${path}: the footer shows its line, company, five site links and the copyright`, async ({
    page,
  }) => {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer).toBeVisible();
    await expect(footer).toContainText("Regenerative food and fibre from Paraguay’s Gran Chaco.");
    await expect(footer).toContainText("An Austrian company with local subsidiaries in Paraguay.");
    await expect(footer).not.toContainText("TO COME");
    await expect(footer).toContainText(`© ${new Date().getFullYear()} Orbolo`);

    const links = footer.getByRole("navigation", { name: "Footer" }).getByRole("link");
    expect(
      await links.evaluateAll((a) => a.map((l) => [l.textContent?.trim(), l.getAttribute("href")])),
    ).toEqual([
      ["Capital", "/capital"],
      ["Markets", "/markets"],
      ["Opportunities", "/opportunities"],
      ["About us", "/about"],
      ["Media kit", "/media"],
    ]);
  });
}

test("only the legal links are labelled Legal, and that group is absent while none is approved", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  // the footer itself is no longer named "Legal" (FR-FOOT-003)
  await expect(page.getByRole("contentinfo", { name: "Legal" })).toHaveCount(0);
  await expect(footer.getByRole("navigation", { name: "Legal" })).toHaveCount(0);
  for (const name of ["Imprint", "Privacy", "Terms"]) {
    await expect(footer.getByRole("link", { name, exact: true })).toHaveCount(0);
  }
});

test("Privacy and Terms are not directly reachable while unapproved — no fabricated legal text", async ({
  page,
}) => {
  await page.goto("/privacy");
  await expect(page.getByText("This page isn’t available yet.")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");

  await page.goto("/terms");
  await expect(page.getByText("This page isn’t available yet.")).toBeVisible();
});

test("there is no Imprint page while its approved text doesn't exist (FR-LEG6-001)", async ({
  request,
}) => {
  expect((await request.get("/imprint")).status()).toBe(404);
});

test("no legal page appears in the sitemap while unapproved", async ({ request }) => {
  const body = await (await request.get("/sitemap.xml")).text();
  for (const route of ["/privacy", "/terms", "/imprint"]) expect(body).not.toContain(route);
});
