import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fillValidRequest, gotoContact, mockFormsEndpoint } from "./support/forms-endpoint";

// specs/006-site-restructure FR-CON-011, FR-A11Y6-001, SC-003, SC-006
// (005 FR-UX-014/016 kept): the form works by keyboard alone at phone and
// desktop widths, and axe finds nothing in any of its states.
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoViolations(page: Page, state: string) {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(
    results.violations.map(
      (v) => `${v.id}: ${v.nodes.length} node(s), e.g. ${v.nodes[0]?.html.slice(0, 140)}`,
    ),
    `axe violations (${state})`,
  ).toEqual([]);
}

test("the form can be completed and sent with the keyboard alone, in field order (SC-003)", async ({
  page,
}) => {
  const endpoint = await mockFormsEndpoint(page, "success");
  await gotoContact(page);
  const focused = () =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLInputElement | null;
      return el?.id || (el?.name && el.value ? `${el.name}:${el.value}` : el?.name) || "";
    });
  const visibleFocus = async () => {
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement!);
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
    });
    expect(outline.style, "focus indicator").not.toBe("none");
    expect(outline.width).toBeGreaterThanOrEqual(2);
  };

  await page.locator("#contact-name").focus();
  await page.keyboard.type("Ana Pérez");
  await visibleFocus();
  await page.keyboard.press("Tab");
  expect(await focused()).toBe("contact-email");
  await page.keyboard.type("ana@example.com");
  await page.keyboard.press("Tab");
  // a radio group is one tab stop; arrows move inside it
  expect(await focused()).toBe("contact-interest-first");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('input[name="interest"][value="estancia-management"]')).toBeChecked();
  await page.keyboard.press("Tab");
  expect(await focused()).toBe("contact-bestDays-first");
  await page.keyboard.press("Space");
  for (let i = 0; i < 7; i++) await page.keyboard.press("Tab");
  expect(await focused()).toBe("contact-bestParts-first");
  await page.keyboard.press("Space");
  await visibleFocus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  expect(await focused()).toBe("contact-timeZone");
  await page.keyboard.press("Tab");
  expect(await focused()).toBe("contact-channel-first");
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  // the phone field is skipped while Video is chosen
  expect(await focused()).toBe("contact-notes");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.hasAttribute("data-form-send"))).toBe(
    true,
  );
  await visibleFocus();
  await page.keyboard.press("Enter");

  await expect(page.locator("[data-form-root='contact'] [data-form-success]")).toBeFocused();
  expect(endpoint.posts).toHaveLength(1);
  expect(endpoint.posts[0].body).toMatchObject({
    interest: "estancia-management",
    bestDays: ["mon"],
    bestParts: ["morning"],
    channel: "video",
  });
});

test("axe finds nothing in the idle, error, failure and success states", async ({ page }) => {
  // reduced motion, so axe reads the settled page, not a section fading in
  await page.emulateMedia({ reducedMotion: "reduce" });
  let behaviour: "serverError" | "success" = "serverError";
  await page.route("https://contact-endpoint.orbolo.test/**", async (route) => {
    const cors = {
      "Access-Control-Allow-Origin": route.request().headers()["origin"] ?? "*",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (route.request().method() === "OPTIONS")
      return route.fulfill({ status: 204, headers: cors });
    return route.fulfill({
      status: behaviour === "success" ? 201 : 500,
      headers: cors,
      body: "{}",
    });
  });
  await gotoContact(page);
  await page.locator("[data-split].is-ready").first().waitFor();
  await expectNoViolations(page, "idle");

  await page.locator('form[data-form="contact"] [data-form-send]').click();
  await expect(page.locator("[data-form-root='contact'] [data-form-summary]")).toBeFocused();
  await expectNoViolations(page, "errors shown");

  await fillValidRequest(page);
  await page.locator('form[data-form="contact"] [data-form-send]').click();
  await expect(page.locator('form[data-form="contact"] [data-form-failure]')).toBeVisible();
  await expectNoViolations(page, "failure shown");

  behaviour = "success";
  await page.locator('form[data-form="contact"] [data-form-send]').click();
  await expect(page.locator("[data-form-root='contact'] [data-form-success]")).toBeVisible();
  await expectNoViolations(page, "success shown");
});

for (const path of ["/contact/thanks", "/contact/error"]) {
  test(`${path}: axe finds nothing`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.locator("[data-split].is-ready").first().waitFor();
    await expectNoViolations(page, path);
  });
}

for (const size of [
  { name: "390", width: 390, height: 844 },
  { name: "1440", width: 1440, height: 900 },
]) {
  test.describe(`at ${size.name}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test("no horizontal scroll, 16px controls, 24px targets", async ({ page }) => {
      await gotoContact(page);
      await page.locator('form[data-form="contact"] [data-form-send]').click(); // the error state is the widest
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      for (const control of await page
        .locator(
          'form[data-form="contact"] :is(input:not([type=hidden]):not([name=website]), textarea, select)',
        )
        .all()) {
        if (!(await control.isVisible())) continue;
        const type = await control.getAttribute("type");
        const box = (await control.boundingBox())!;
        if (type === "radio" || type === "checkbox") {
          expect(box.width).toBeGreaterThanOrEqual(24);
          expect(box.height).toBeGreaterThanOrEqual(24);
        } else {
          // iOS zooms the page when a focused control's text is under 16px
          expect(
            await control.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
          ).toBeGreaterThanOrEqual(16);
          expect(box.height).toBeGreaterThanOrEqual(24);
        }
      }
      for (const link of await page
        .locator("[data-form-root='contact'] [data-form-summary] a")
        .all()) {
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
      }
    });
  });
}
