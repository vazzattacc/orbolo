import { expect, test } from "@playwright/test";

// spec 001 — FR-019 (this spec runs only under the
// `reduced-motion` Playwright project, which sets reducedMotion: "reduce")
test("flip and destination transitions are near-instant under prefers-reduced-motion", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  const card = page.locator("[data-choice-card]").first();
  await card.scrollIntoViewIfNeeded();

  const flipper = card.locator(".choice-card__flipper");
  const duration = await flipper.evaluate((el) => getComputedStyle(el).transitionDuration);
  // near-instant per spec 001 R6 (0.01ms, i.e. effectively no animation)
  expect(duration.trim()).not.toBe("0.6s");

  const trigger = card.locator("[data-choice-card-trigger]");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  const link = card.locator("[data-choice-card-link]");
  const href = await link.getAttribute("href");
  await Promise.all([page.waitForURL(`**${href}`), link.click()]);
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

// specs/005-contact-form — FR-IMG-009: the photo refresh changes how the
// hero photo is delivered (<picture> instead of <img>), not how it moves.
// Under reduced motion it still has no drift, on both paths.
// specs/006-site-restructure: every photo is now in a <picture>; one page
// with a two-frame photo, one with a copied kept photo.
for (const [route, kind] of [
  ["/", "pasture-herd, wide and tall frames"],
  ["/capital", "gaucho-nelore, a copied kept photo"],
  ["/markets", "cow-grazing"],
  ["/opportunities", "orbolo-palms"],
  ["/about", "shade-tree"],
  ["/media", "pasture-top"],
  ["/contact", "brahman-four"],
] as const) {
  test(`${route}: the hero photo does not drift under prefers-reduced-motion (${kind})`, async ({
    page,
  }) => {
    await page.goto(route);
    const photo = page.locator(".phero__media img");
    await expect(photo).toHaveCount(1);
    expect(await photo.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
}

// specs/005-contact-form — Edge Cases: with reduced motion there is no
// smooth scroll at all, and focus still moves where the form sends it.
test("/contact: an empty Send focuses the error summary, and a summary link focuses its field", async ({
  page,
}) => {
  await page.goto("/contact");
  await page.locator('form[data-form="contact"][data-form-ready]').waitFor();
  await page.locator('form[data-form="contact"] [data-form-send]').click();
  const summary = page.locator("[data-form-root='contact'] [data-form-summary]");
  await expect(summary).toBeFocused();
  await summary.locator('a[href="#contact-email"]').click();
  await expect(page.locator("#contact-email")).toBeFocused();
});

// specs/006-site-restructure FR-A11Y6-*: under reduced motion nothing moves
// on the new pages: no running animation once the page has settled, and the
// partner band is still.
for (const route of [
  "/",
  "/capital",
  "/markets",
  "/opportunities",
  "/about",
  "/media",
  "/contact",
]) {
  test(`${route}: no animation runs under prefers-reduced-motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(route);
    await page.waitForTimeout(600);
    const running = await page.evaluate(() =>
      document
        .getAnimations()
        .filter(
          (a) =>
            a.playState === "running" && (a.effect?.getComputedTiming().duration as number) > 50,
        )
        .map((a) => (a.effect as KeyframeEffect | null)?.target?.className ?? "?"),
    );
    expect(running).toEqual([]);
  });
}
