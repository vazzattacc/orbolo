import { expect, test } from "@playwright/test";

// spec 003 — FR-SEO-007/008, SC-005, SC-006; specs/006-site-restructure FR-SEO6-002/003

test("robots.txt allows all crawlers and references the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain("User-agent: *");
  expect(body).toContain("Allow: /");
  expect(body).toContain("Sitemap: https://orbolo.com/sitemap.xml");
});

test("sitemap.xml lists exactly the published pages: no 404, redirects or result pages", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const body = await response.text();

  const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  expect(locs).toEqual(
    ["/", "/about", "/capital", "/contact", "/markets", "/media", "/opportunities"]
      .map((route) => `https://orbolo.com${route}`)
      .sort(),
  );
  // redirected and Spanish routes never appear
  for (const route of ["/invest", "/beef", "/land", "/es"]) expect(body).not.toContain(`orbolo.com${route}<`);
  expect(body).not.toContain("/404");
  expect(body).not.toContain("/contact/");
  // Privacy/Terms aren't approved yet — must not appear until they are.
  expect(body).not.toContain("/privacy");
  expect(body).not.toContain("/terms");
});

test("favicon, manifest, and the shared social-preview image all resolve", async ({ request }) => {
  for (const path of [
    "/favicon.ico",
    "/apple-touch-icon.png",
    "/icon-192.png",
    "/icon-512.png",
    "/site.webmanifest",
    "/images/social/og-default.png",
  ]) {
    const response = await request.get(path);
    expect(response.status(), `${path} should return 200`).toBe(200);
  }
});
