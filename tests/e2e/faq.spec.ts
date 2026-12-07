import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-HOME-006/007, FR-A11Y6-002, US2 AS4, SC-010.
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("four groups in deck order, each a heading over its questions", async ({ page }) => {
  const faq = page.locator('[data-section="faq"]');
  await expect(faq.getByRole("heading", { level: 2 })).toHaveText("FAQ");
  expect(await faq.getByRole("heading", { level: 3 }).allTextContents()).toEqual([
    "About Orbolo",
    "Investing",
    "Market access",
    "Visiting",
  ]);
  await expect(faq.locator("details")).toHaveCount(15);
  for (const [group, count] of [
    ["About Orbolo", 4],
    ["Investing", 7],
    ["Market access", 3],
    ["Visiting", 1],
  ] as const) {
    await expect(faq.getByRole("group", { name: group }).locator("details"), group).toHaveCount(
      count,
    );
  }
});

test("every question is closed at load, with its answer in the page", async ({ page }) => {
  const items = page.locator('[data-section="faq"] details');
  for (const item of await items.all()) {
    await expect(item).not.toHaveAttribute("open");
    expect(
      ((await item.locator(".faq__answer").textContent()) ?? "").trim().length,
    ).toBeGreaterThan(0);
  }
  // no heading inside a summary (MWG accordion guide)
  await expect(page.locator('[data-section="faq"] summary :is(h1,h2,h3,h4,h5,h6)')).toHaveCount(0);
});

test("questions open and close independently, by mouse and keyboard", async ({ page }) => {
  const items = page.locator('[data-section="faq"] details');
  const first = items.nth(0);
  const second = items.nth(1);
  await first.locator("summary").click();
  await expect(first).toHaveAttribute("open", "");
  await second.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(second).toHaveAttribute("open", "");
  await expect(first).toHaveAttribute("open", ""); // still open: not exclusive
  await page.keyboard.press("Space");
  await expect(second).not.toHaveAttribute("open");
});

test("the FAQ structured data matches the visible questions and answers", async ({ page }) => {
  const json = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(json!);
  expect(data["@type"]).toBe("FAQPage");
  const visible = await page.locator('[data-section="faq"] details').evaluateAll((items) =>
    items.map((d) => ({
      q: d.querySelector("summary .faq__q")!.textContent!.trim(),
      a: d.querySelector(".faq__answer")!.textContent!.trim(),
    })),
  );
  expect(
    data.mainEntity.map((e: { name: string; acceptedAnswer: { text: string } }) => ({
      q: e.name,
      a: e.acceptedAnswer.text,
    })),
  ).toEqual(visible);
});

test("only Home carries FAQ structured data", async ({ page }) => {
  for (const route of ["/capital", "/about"]) {
    await page.goto(route);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  }
});
