import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

const CHOICES_JSON = fileURLToPath(new URL("../../src/content/choices/choices.json", import.meta.url));
const original = readFileSync(CHOICES_JSON, "utf-8");

// Both tests here mutate the shared choices.json fixture; run them serially
// so they never race each other (no other spec file touches this fixture),
// and never race Astro dev's own HMR-triggered reload of the page (which
// fires autonomously on a content change — an explicit page.reload() here
// would race that autonomous reload and intermittently land mid-navigation).
test.describe.configure({ mode: "serial" });

test.afterEach(() => {
  writeFileSync(CHOICES_JSON, original);
});

// spec 001 — FR-008, FR-015 (kept by specs/006-site-restructure FR-HOME-003): editing only the content
// configuration is reflected on reload, with zero ChoiceCard/ChoiceGrid code
// changes. This is an e2e test, not a Vitest unit test, because Astro
// Content Collections are a build/dev-sync-time data source (see
// tests/unit/content-collections.test.ts and scripts/warm-content-store.mjs) —
// getCollection() does not re-read the file live within a single process,
// but the running `astro dev` server's content watcher does re-sync on
// file change and pushes an HMR reload, which is exactly the "content
// owner edits JSON, the page updates" workflow the spec describes.
test("editing a card's title in choices.json is reflected on reload with no component changes", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  await expect(page.getByRole("heading", { name: "Looking for a supplier?", exact: true })).toBeVisible();

  const updated = JSON.parse(original);
  updated[1].title = "Supplier (edited by test)?";
  writeFileSync(CHOICES_JSON, JSON.stringify(updated, null, 2));

  // No manual reload: Astro dev's content watcher pushes its own HMR
  // reload once it re-syncs — this just waits for that to land.
  await expect(page.getByRole("heading", { name: "Supplier (edited by test)?" }).first()).toBeVisible({
    timeout: 15_000,
  });
});

// User Story 4 acceptance scenario 2 — a 4th card, added purely via
// configuration, renders correctly alongside the existing three, flip
// interaction included, with no component code changes.
test("a 4th card added purely via configuration renders and flips correctly", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-choice-card-ready]").first().waitFor();
  const cards = page.locator("[data-choice-card]");
  await expect(cards).toHaveCount(3);

  const updated = JSON.parse(original);
  updated.push({
    id: "partners",
    title: "Partners?",
    body: "A fourth card added purely through configuration, for this test.",
    linkLabel: "Partners",
    photo: { name: "florian", alt: "A test photo." },
    destination: "/partners",
    order: 4,
    locale: "en",
  });
  writeFileSync(CHOICES_JSON, JSON.stringify(updated, null, 2));

  await expect(cards).toHaveCount(4, { timeout: 15_000 });
  // Content-layer changes can trigger more than one HMR reload in close
  // succession; let the page fully settle before interacting further.
  await page.waitForLoadState("networkidle");
  await expect(cards).toHaveCount(4);

  const fourth = cards.last();
  await fourth.scrollIntoViewIfNeeded();
  const trigger = fourth.locator("[data-choice-card-trigger]");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(fourth.locator("[data-choice-card-link]")).toHaveAttribute("href", "/partners");
});
