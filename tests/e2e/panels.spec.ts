import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fillValidRequest, mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-CON-006…009, FR-A11Y6-003, US1 AS2/AS3,
// edge cases "two different preselections" and "panel on /contact".
const panel = (page: Page) => page.locator("dialog#panel-call");
const checked = (page: Page) => panel(page).locator('input[name="interest"]:checked');

async function ready(page: Page, path: string) {
  await page.goto(path);
  await page.locator("#panel-call form[data-form-ready]").waitFor({ state: "attached" });
}

test("Capital's button opens the panel on Name with Remote Rancher preselected; the page behind is inert", async ({
  page,
}) => {
  await ready(page, "/capital");
  const opener = page.locator('[data-section="hero"] a[data-panel-open="call"]');
  await opener.click();
  await expect(panel(page)).toBeVisible();
  expect(
    await panel(page).evaluate((d) => (d as HTMLDialogElement).open && d.matches(":modal")),
  ).toBe(true);
  await expect(page.locator("#call-name")).toBeFocused();
  await expect(checked(page)).toHaveValue("remote-rancher");
  await expect(page).toHaveURL(/\/capital\/?$/);
  await expect(panel(page).getByRole("heading", { level: 2 })).toHaveText("Let’s talk.");
  await expect(panel(page)).toHaveAccessibleName("Let’s talk.");
  // the page behind is inert: Tab never lands on it (past the last field the
  // browser may move focus to its own toolbar: then nothing in the page has it)
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => {
        const el = document.activeElement;
        return !el || el === document.body || el.closest("dialog#panel-call") !== null;
      }),
    ).toBe(true);
  }
});

test("Esc and the close button close it; focus returns to the opener; typed values stay", async ({
  page,
}) => {
  await ready(page, "/");
  const opener = page.locator('[data-section="hero"] a[data-panel-open="call"]');
  await opener.click();
  await page.locator("#call-name").fill("Ana Pérez");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  await expect(page.locator("#call-name")).toHaveValue("Ana Pérez");
  await panel(page).getByRole("button", { name: "Close" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(opener).toBeFocused();
});

test("preselection: each button sets its own until the visitor picks one", async ({ page }) => {
  await ready(page, "/capital");
  await page.locator('[data-section="hero"] a[data-panel-open="call"]').click();
  await expect(checked(page)).toHaveValue("remote-rancher");
  await page.keyboard.press("Escape");
  // the menu button has no preselection: nothing selected
  await page.locator('[data-nav] a[data-panel-open="call"]').click();
  await expect(checked(page)).toHaveCount(0);
  // the visitor picks one; no button changes it any more
  await panel(page).getByRole("radio", { name: "Press" }).check();
  await page.keyboard.press("Escape");
  await page.locator('[data-section="closing"] a[data-panel-open="call"]').click();
  await expect(checked(page)).toHaveValue("press");
});

for (const [path, section, interest] of [
  ["/", "hero", null],
  ["/", "closing", null],
  ["/capital", "hero", "remote-rancher"],
  ["/capital", "closing", "remote-rancher"],
] as const) {
  test(`${path} ${section}: the button opens the panel${interest ? ` with ${interest}` : " with nothing preselected"}`, async ({
    page,
  }) => {
    await ready(page, path);
    await page.locator(`[data-section="${section}"] a[data-panel-open="call"]`).click();
    await expect(panel(page)).toBeVisible();
    if (interest) await expect(checked(page)).toHaveValue(interest);
    else await expect(checked(page)).toHaveCount(0);
  });
}

test("the menu's Request a call opens the panel on every page but /contact", async ({ page }) => {
  for (const path of ["/", "/capital", "/markets", "/opportunities", "/about", "/media"]) {
    await ready(page, path);
    await page.locator('[data-nav] a[data-panel-open="call"]').click();
    await expect(panel(page), path).toBeVisible();
    await page.keyboard.press("Escape");
  }
});

test("on /contact there is no panel: the buttons move focus to the form", async ({ page }) => {
  await page.goto("/contact");
  await page.locator('form[data-form="contact"][data-form-ready]').waitFor();
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.locator('[data-nav] a[data-panel-open="call"]').click();
  await expect(page).toHaveURL(/\/contact\/?$/);
  await expect(page.locator("#contact-name")).toBeFocused();
});

test("no id appears twice on any page", async ({ page }) => {
  for (const path of ["/", "/capital", "/contact"]) {
    await page.goto(path);
    const duplicates = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    });
    expect(duplicates, path).toEqual([]);
  }
});

test("opening the panel doesn't shift the page sideways", async ({ page }) => {
  await ready(page, "/capital");
  const before = await page.locator("main").evaluate((m) => m.getBoundingClientRect().left);
  await page.locator('[data-section="hero"] a[data-panel-open="call"]').click();
  await expect(panel(page)).toBeVisible();
  const after = await page.locator("main").evaluate((m) => m.getBoundingClientRect().left);
  expect(after).toBe(before);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBe(0);
});

test("sending from the panel shows the success text in it, with the close button kept", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await ready(page, "/capital");
  await page.locator('[data-section="hero"] a[data-panel-open="call"]').click();
  await fillValidRequest(page, "call", "Remote Rancher");
  await panel(page).locator("[data-form-send]").click();
  await expect(panel(page).locator("[data-form-success]")).toBeFocused();
  await expect(panel(page).getByRole("button", { name: "Close" })).toBeVisible();
  expect(endpoint.posts[0].body).toMatchObject({ interest: "remote-rancher", page: "/capital" });
});

test("a modifier click opens /contact itself, as a link would", async ({ page }) => {
  await ready(page, "/capital");
  const opener = page.locator('[data-section="hero"] a[data-panel-open="call"]');
  await expect(opener).toHaveAttribute("href", "/contact?interest=remote-rancher");
  const [popup] = await Promise.all([
    page.context().waitForEvent("page"),
    opener.click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await expect(panel(page)).toBeHidden();
  await popup.close();
});

test("axe finds nothing with the panel open and closed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page, "/capital");
  const scan = async (state: string) => {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 140)}`),
      state,
    ).toEqual([]);
  };
  await scan("closed");
  await page.locator('[data-section="hero"] a[data-panel-open="call"]').click();
  await expect(panel(page)).toBeVisible();
  await scan("open");
});

// specs/006-site-restructure FR-OPP-008, FR-CON-006, FR-A11Y6-007, US5 AS3
for (const [name, interest] of [
  ["Let’s talk – Partnering", "partnering"],
  ["Offer your skills", "other"],
  ["Let’s talk – Introducing someone", "introducing"],
] as const) {
  test(`Opportunities: ${name} opens the call panel with ${interest} preselected`, async ({
    page,
  }) => {
    await ready(page, "/opportunities");
    const opener = page.locator('[data-section="join"]').getByRole("link", { name, exact: true });
    await expect(opener).toHaveAttribute("href", `/contact?interest=${interest}`);
    await opener.click();
    await expect(panel(page)).toBeVisible();
    await expect(checked(page)).toHaveValue(interest);
  });
}

test("the two Let’s talk buttons have distinct names that start with their visible text", async ({
  page,
}) => {
  await page.goto("/opportunities");
  const buttons = page.locator('[data-section="join"] a[data-panel-open="call"]');
  const pairs = await buttons.evaluateAll((links) =>
    links.map((a) => [a.textContent?.replace(/\s+/g, " ").trim(), a.getAttribute("aria-label")]),
  );
  expect(pairs).toEqual([
    ["Let’s talk", "Let’s talk – Partnering"],
    ["Offer your skills", null],
    ["Let’s talk", "Let’s talk – Introducing someone"],
  ]);
});
