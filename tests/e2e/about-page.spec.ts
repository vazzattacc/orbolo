import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-ABOUT-001…005, US6 AS1/AS2.
test.beforeEach(async ({ page }) => {
  await page.goto("/about");
});

test("the sections come in deck order", async ({ page }) => {
  expect(
    await page
      .locator("main [data-section]")
      .evaluateAll((s) => s.map((e) => e.getAttribute("data-section"))),
  ).toEqual([
    "hero",
    "ch1",
    "ch2",
    "ch3",
    "ch4",
    "pillars",
    "principles",
    "team",
    "partners",
    "glossary",
    "closing",
  ]);
});

test("the chapter titles and the other section titles are visible headings (FR-GEN6-008)", async ({
  page,
}) => {
  for (const heading of [
    "Chapter 1 – How it began",
    "Chapter 2 – The founder",
    "Chapter 3 – The Chaco, split in two",
    "Chapter 4 – What we’re building now",
    "How it fits together",
    "How we work",
    "Team",
    "Who we work with",
  ]) {
    await expect(page.getByRole("heading", { name: heading, level: 2, exact: true })).toBeVisible();
  }
});

test("the founder's quote is a quotation with its attribution (FR-ABOUT-005)", async ({ page }) => {
  const figure = page.locator('[data-section="ch2"] figure.quote');
  await expect(figure.locator("blockquote")).toContainText(
    "Every generation farmed with what it knew.",
  );
  await expect(figure.locator("figcaption")).toHaveText("– Florian Senger-Weiss");
  expect(
    await figure.locator("blockquote").evaluate((el) => getComputedStyle(el).fontFamily),
  ).toContain("Orbolo Script");
});

test("chapter 3 carries its Amazon paragraph", async ({ page }) => {
  await expect(page.locator('[data-section="ch3"]')).toContainText(
    "More and more evidence suggests the Chaco’s rain depends on the Amazon",
  );
});

test("the cycle: four links in reading order, Education at the heart (FR-ABOUT-002)", async ({
  page,
}) => {
  const links = page.locator('[data-section="pillars"] ol > li a');
  expect(
    await links.evaluateAll((a) => a.map((l) => [l.textContent?.trim(), l.getAttribute("href")])),
  ).toEqual([
    ["Capital", "/capital"],
    ["Production", "/capital#prefer-land"],
    ["Markets", "/markets"],
    ["Education", "/opportunities#project-education"],
  ]);
});

for (const [name, target, heading] of [
  ["Production", "#prefer-land-heading", "Prefer land?"],
  ["Education", "#project-education", "Education"],
] as const) {
  test(`the cycle's ${name} link lands on its block, below the menu`, async ({ page }) => {
    await page.locator('[data-section="pillars"]').getByRole("link", { name, exact: true }).click();
    await page.waitForTimeout(1000);
    await expect(page.locator(target)).toContainText(heading);
    const navBottom = await page
      .locator("[data-nav]")
      .evaluate((n) => n.getBoundingClientRect().bottom);
    const top = await page.locator(target).evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(navBottom);
    expect(top).toBeLessThan(500);
  });
}

test("the team shows the five names only: no roles or photos yet (FR-ABOUT-003)", async ({
  page,
}) => {
  const team = page.locator('[data-section="team"]');
  expect(await team.locator("li").allTextContents()).toEqual([
    "Florian Senger-Weiss",
    "Shirley Zavala",
    "Jose Luis Laneri",
    "Yimmy Reistenbach",
    "Emily Edgars",
  ]);
  await expect(team.locator("img")).toHaveCount(0);
});

test("who we work with: the paragraph, no logo row until logos exist", async ({ page }) => {
  await expect(page.locator('[data-section="partners"] img')).toHaveCount(0);
  await expect(page.locator('[data-section="partners"]')).toContainText(
    "Orbolo is a member of the Roundtable",
  );
});

test("the glossary is a fold, closed at load, with its six terms (FR-ABOUT-004)", async ({
  page,
}) => {
  const fold = page.locator('[data-section="glossary"] details');
  await expect(fold).not.toHaveAttribute("open");
  await expect(fold.locator("summary")).toHaveText("Words we use");
  await expect(fold.locator("dt")).toHaveCount(6);
  await expect(fold.locator("dd")).toHaveCount(6);
  await fold.locator("summary").click();
  await expect(fold.locator("dt").first()).toHaveText("Sustainability");
});

test("the closing requests a call with nothing preselected", async ({ page }) => {
  const closing = page.locator('[data-section="closing"]');
  await expect(closing.getByRole("heading", { level: 2 })).toHaveText(
    "The best way to know us is to meet us. Let’s talk first, then come and see it for yourself.",
  );
  await expect(closing.getByRole("link", { name: "Request a call" })).toHaveAttribute(
    "href",
    "/contact",
  );
});

test("the chapter photos describe what they show", async ({ page }) => {
  for (const img of await page.locator('[data-section^="ch"] img').all()) {
    expect(((await img.getAttribute("alt")) ?? "").length).toBeGreaterThan(0);
  }
});
