import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-GEN6-005, SC-010: what doesn't exist yet is
// hidden, never left as an empty shell: no empty figure, image, logo row,
// icon, map or download, and no "#" link.
test.use({ reducedMotion: "reduce" });

const ROUTES = [
  "/",
  "/capital",
  "/markets",
  "/opportunities",
  "/about",
  "/media",
  "/contact",
  "/404",
];

for (const route of ROUTES) {
  test(`${route}: nothing empty is left behind`, async ({ page }) => {
    await page.goto(route);
    const problems = await page.evaluate(() => {
      const found: string[] = [];
      const main = document.querySelector("main")!;
      for (const img of main.querySelectorAll("img")) {
        const src = img.getAttribute("src") ?? "";
        if (!src || src === "#" || src.startsWith("data:,"))
          found.push(`image without a source: ${img.outerHTML.slice(0, 80)}`);
      }
      for (const fig of main.querySelectorAll("figure")) {
        if (!fig.querySelector("img, blockquote, svg, picture") && !fig.textContent?.trim())
          found.push("empty figure");
      }
      for (const list of main.querySelectorAll("ul, ol, dl")) {
        // a form's error summary is filled when there are errors, and hidden until then
        if (!list.children.length && !list.closest("[hidden]"))
          found.push(`empty list: ${list.className}`);
      }
      for (const a of document.querySelectorAll("a")) {
        const href = a.getAttribute("href");
        if (href === null || href === "" || href === "#")
          found.push(`link without a target: ${a.textContent?.trim()}`);
        if (a.hasAttribute("download")) found.push(`download link: ${a.textContent?.trim()}`);
      }
      for (const el of main.querySelectorAll("iframe, [class*='map'], [class*='logo-row']")) {
        found.push(`placeholder element: ${el.tagName} ${el.className}`);
      }
      // the deck's bracket notes and filler text; About's "Education, coming soon," is deck copy
      if (/\[TO COME|\[TBD|lorem ipsum|\bplaceholder\b/i.test(main.textContent ?? ""))
        found.push("placeholder text");
      return found;
    });
    expect(problems).toEqual([]);
  });
}
