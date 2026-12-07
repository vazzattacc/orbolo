import { expect, test } from "@playwright/test";

// specs/006-site-restructure FR-MEDIA-001, US6 AS4.
test("the media kit: headline, the paragraph, the 50-word introduction, no download yet", async ({
  page,
}) => {
  await page.goto("/media");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Media kit");
  const main = page.locator("main");
  await expect(main).toContainText("Writing about Orbolo? Here’s everything you need");
  await expect(main.getByRole("group", { name: "Short introduction" })).toContainText(
    "Orbolo is the operator on the ground",
  );
  await expect(main).toContainText(
    "Founded by Florian Senger-Weiss, whose family’s cattle history in Paraguay goes back to 1889.",
  );
  await expect(main.locator("a[download]")).toHaveCount(0);
});

test("“contact form” opens the call panel with Press preselected", async ({ page }) => {
  await page.goto("/media");
  await page.locator("#panel-call form[data-form-ready]").waitFor({ state: "attached" });
  const link = page.locator("main").getByRole("link", { name: "contact form" });
  await expect(link).toHaveAttribute("href", "/contact?interest=press");
  await link.click();
  await expect(page.locator("dialog#panel-call")).toBeVisible();
  await expect(page.locator('#panel-call input[name="interest"]:checked')).toHaveValue("press");
});
