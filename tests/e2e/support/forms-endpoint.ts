import type { Page, Request } from "@playwright/test";

/**
 * Stands in for the forms endpoint (specs/006-site-restructure
 * contracts/forms-endpoint.md, extending 005's contact endpoint). The real
 * server lives in another repository; the site is only ever tested against
 * this mock. The test dev server (scripts/ensure-dev-server.mjs) points at a
 * reserved `.test` host, so a request that isn't intercepted here can never
 * reach anything.
 */
export const FORMS_ENDPOINT = "https://contact-endpoint.orbolo.test/contact";

export type EndpointBehaviour =
  "success" | "fieldErrors" | "rateLimited" | "serverError" | "networkError" | "hang";

export interface EndpointMock {
  /** Every POST received, in order. */
  posts: Array<{ contentType: string; body: Record<string, unknown> }>;
}

interface MockOptions {
  /** Body of the 422 for `fieldErrors`. */
  fieldErrors?: Record<string, string>;
}

function readBody(request: Request): Record<string, unknown> {
  const contentType = request.headers()["content-type"] ?? "";
  if (contentType.includes("application/json"))
    return request.postDataJSON() as Record<string, unknown>;
  // repeated keys (bestDays, bestParts) become arrays
  const body: Record<string, unknown> = {};
  for (const [key, value] of new URLSearchParams(request.postData() ?? "")) {
    const seen = body[key];
    body[key] = seen === undefined ? value : Array.isArray(seen) ? [...seen, value] : [seen, value];
  }
  return body;
}

export async function mockFormsEndpoint(
  page: Page,
  behaviour: EndpointBehaviour,
  options: MockOptions = {},
): Promise<EndpointMock> {
  const mock: EndpointMock = { posts: [] };

  await page.route("https://contact-endpoint.orbolo.test/**", async (route) => {
    const request = route.request();
    const origin = request.headers()["origin"] ?? new URL(page.url()).origin;
    const cors = { "Access-Control-Allow-Origin": origin };

    // 005 FR-API-008: the preflight a real server answers for a cross-origin JSON POST
    if (request.method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: {
          ...cors,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "600",
        },
      });
      return;
    }

    // the "I'm in" counter reads `{endpoint}/counts` (contracts/forms-endpoint.md); not a submission
    if (request.method() === "GET") {
      await route.fulfill({
        status: 200,
        headers: cors,
        contentType: "application/json",
        body: '{"counts":{}}',
      });
      return;
    }

    const contentType = request.headers()["content-type"] ?? "";
    const body = readBody(request);
    mock.posts.push({ contentType, body });

    // Without JavaScript the form posts natively and the server redirects
    // (005 FR-API-003…005): to the thanks page, or to the failure page.
    if (!contentType.includes("application/json")) {
      const target = behaviour === "success" ? "thanks" : "error";
      await route.fulfill({ status: 303, headers: { Location: `${origin}/contact/${target}` } });
      return;
    }

    switch (behaviour) {
      case "success":
        await route.fulfill({
          status: 201,
          headers: cors,
          contentType: "application/json",
          body: '{"ok":true}',
        });
        return;
      case "fieldErrors":
        await route.fulfill({
          status: 422,
          headers: cors,
          contentType: "application/json",
          body: JSON.stringify({ errors: options.fieldErrors ?? { email: "invalid" } }),
        });
        return;
      case "rateLimited":
        await route.fulfill({ status: 429, headers: cors });
        return;
      case "serverError":
        await route.fulfill({ status: 500, headers: cors });
        return;
      case "networkError":
        await route.abort();
        return;
      case "hang":
        // never answered: the page's own 15 s limit has to end it
        return;
    }
  });

  return mock;
}

/** Fills every required contact field with valid values; `prefix` is "contact" (page) or "call" (panel). */
export async function fillValidRequest(page: Page, prefix = "contact", interest = "Buying") {
  const form = page.locator(`form:has(#${prefix}-name)`);
  await page.locator(`#${prefix}-name`).fill("Ana Pérez");
  await page.locator(`#${prefix}-email`).fill("ana@example.com");
  await form.getByRole("radio", { name: interest, exact: true }).check();
  await form.getByRole("checkbox", { name: "Monday" }).check();
  await form.getByRole("checkbox", { name: "Wednesday" }).check();
  await form.getByRole("checkbox", { name: "Morning (8–12)" }).check();
  await form.getByRole("radio", { name: "Video", exact: true }).check();
}

/** The page is ready for script-driven tests once the form script has wired the form. */
export async function gotoContact(page: Page, path = "/contact") {
  await page.goto(path);
  await page.locator("form[data-form][data-form-ready]").first().waitFor();
}
