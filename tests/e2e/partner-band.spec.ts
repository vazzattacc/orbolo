import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-HOME-009, FR-A11Y6-004, US2 AS5, SC-006.
const NAMES = [
  "Roundtable for Sustainable Beef Paraguay (member)",
  "CREA",
  "Ganadería a Pasto (GAPP)",
  "Estancia El Tapir",
];

const band = (page: import("@playwright/test").Page) => page.locator('[data-section="partners"]');
const playState = (page: import("@playwright/test").Page) =>
  band(page)
    .locator(".partners__track")
    .evaluate((el) => getComputedStyle(el).animationPlayState);

test.describe("motion allowed", () => {
  test.use({ reducedMotion: "no-preference" });

  test("each partner is announced once; the loop's copy is hidden from assistive technology", async ({
    page,
  }) => {
    await page.goto("/");
    const region = page.getByRole("region", { name: "Partners" });
    expect(await region.getByRole("listitem").allTextContents()).toEqual(NAMES);
    await expect(band(page).locator('[aria-hidden="true"] li')).toHaveCount(NAMES.length);
  });

  test("it moves, and a visible button pauses and plays it", async ({ page }) => {
    await page.goto("/");
    const toggle = band(page).getByRole("button");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveText("Pause");
    await expect(toggle).not.toHaveAttribute("aria-pressed");
    expect(
      await band(page)
        .locator(".partners__track")
        .evaluate((el) => getComputedStyle(el).animationName),
    ).not.toBe("none");
    await page.mouse.move(0, 0);
    expect(await playState(page)).toBe("running");

    await toggle.click();
    await expect(toggle).toHaveText("Play");
    await page.mouse.move(0, 0);
    expect(await playState(page)).toBe("paused");
    await toggle.click();
    await expect(toggle).toHaveText("Pause");
  });

  test("it pauses while hovered or while something inside has focus", async ({ page }) => {
    await page.goto("/");
    await band(page).scrollIntoViewIfNeeded();
    await band(page).locator(".partners__viewport").hover();
    expect(await playState(page)).toBe("paused");
    await page.mouse.move(0, 0);
    expect(await playState(page)).toBe("running");
    await band(page).getByRole("button").focus();
    expect(await playState(page)).toBe("paused");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("it never moves and offers no button", async ({ page }) => {
    await page.goto("/");
    expect(
      await band(page)
        .locator(".partners__track")
        .evaluate((el) => getComputedStyle(el).animationName),
    ).toBe("none");
    await expect(band(page).getByRole("button")).toBeHidden();
    for (const name of NAMES)
      await expect(band(page).getByText(name, { exact: true }).first()).toBeVisible();
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "no-preference" });

  test("it stands still, every name readable, no button", async ({ page }) => {
    await page.goto("/");
    expect(
      await band(page)
        .locator(".partners__track")
        .evaluate((el) => getComputedStyle(el).animationName),
    ).toBe("none");
    await expect(band(page).getByRole("button")).toBeHidden();
    for (const name of NAMES)
      await expect(band(page).getByText(name, { exact: true }).first()).toBeVisible();
  });
});
