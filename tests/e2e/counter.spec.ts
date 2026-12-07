import { expect, test, type Page } from "@playwright/test";

// specs/006-site-restructure FR-OPP-004, US4 AS2/AS3, SC-005, against a mocked
// counts endpoint (contracts/forms-endpoint.md, "Counts"). The gate-closed
// case (no request at all) is in forms-closed-production.spec.ts.
const COUNTS = "https://contact-endpoint.orbolo.test/contact/counts";
const line = (page: Page, id: string) => page.locator(`#project-${id} [data-counter]`);

async function mockCounts(
  page: Page,
  answer: "ok" | "error" | "hang",
  counts: Record<string, number> = {},
) {
  const requests: string[] = [];
  await page.route(COUNTS, async (route) => {
    requests.push(`${route.request().method()} ${route.request().url()}`);
    const cors = { "Access-Control-Allow-Origin": "*" };
    if (answer === "error") return route.fulfill({ status: 500, headers: cors });
    if (answer === "hang") return; // never answered
    return route.fulfill({
      status: 200,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify({ counts }),
    });
  });
  return requests;
}

test("one request for all projects; from 10 the card shows the count, below 10 the fallback", async ({
  page,
}) => {
  const requests = await mockCounts(page, "ok", {
    buffalo: 10,
    education: 9,
    "native-forest": 137,
  });
  await page.goto("/opportunities");
  await expect(line(page, "buffalo")).toHaveText("10 people are in.");
  await expect(line(page, "native-forest")).toHaveText("137 people are in.");
  await expect(line(page, "education")).toHaveText("Be one of the first.");
  await expect(line(page, "remote-beekeeper")).toHaveText("Be one of the first.");
  await page.waitForTimeout(300);
  expect(requests).toEqual([`GET ${COUNTS}`]);
  // the count never shows beside the fallback
  await expect(page.locator("#project-buffalo")).not.toContainText("Be one of the first.");
});

test("an error leaves every card on the fallback, the buttons usable", async ({ page }) => {
  await mockCounts(page, "error");
  await page.goto("/opportunities");
  await page.waitForTimeout(500);
  for (const card of await page.locator("[data-counter]").all())
    await expect(card).toHaveText("Be one of the first.");
  await expect(page.getByRole("button", { name: "I’m in – Buffalo" })).toBeEnabled();
});

test("no answer within 5 seconds leaves the fallback", async ({ page }) => {
  await page.clock.install();
  await mockCounts(page, "hang");
  await page.goto("/opportunities");
  await page.clock.fastForward(5_500);
  for (const card of await page.locator("[data-counter]").all())
    await expect(card).toHaveText("Be one of the first.");
});

test("the request carries no cookie and no personal data", async ({ page }) => {
  let headers: Record<string, string> = {};
  await page.route(COUNTS, async (route) => {
    headers = route.request().headers();
    return route.fulfill({
      status: 200,
      headers: { "Access-Control-Allow-Origin": "*" },
      body: '{"counts":{}}',
    });
  });
  await page.goto("/opportunities");
  await page.waitForTimeout(500);
  expect(headers.cookie).toBeUndefined();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every card shows the fallback", async ({ page }) => {
    await page.goto("/opportunities");
    for (const card of await page.locator("[data-counter]").all())
      await expect(card).toHaveText("Be one of the first.");
  });
});
