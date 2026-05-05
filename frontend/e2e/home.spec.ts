import { test, expect } from "@playwright/test";

test.describe("home / warehouse simulator", () => {
  test("nav renders all top-level destinations", async ({ page }) => {
    await page.goto("/");
    const nav = page.locator("nav.top");
    await expect(nav).toContainText("caskagent");
    await expect(nav).toContainText("Portfolio");
    await expect(nav).toContainText("Collection");
    await expect(nav).toContainText("My shelf");
  });

  test("home page mounts an R3F canvas", async ({ page }) => {
    await page.goto("/");
    // R3F renders a <canvas> element into the page once the scene mounts.
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 10_000 });
  });
});
