import { test, expect } from "@playwright/test";

test.describe("warehouse 3D scene", () => {
  test("/warehouses/1 mounts the warehouse canvas", async ({ page }) => {
    await page.goto("/warehouses/1");
    // Scene canvas appears once data fetch resolves (proxied to :8080).
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 15_000 });
  });

  test("warehouse-scoped API responds with assets", async ({ request }) => {
    const res = await request.get("/api/warehouses/1/assets?limit=3");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(Array.isArray(body)).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);
    expect(body[0]).toHaveProperty("slug");
    expect(body[0]).toHaveProperty("warehouseId", 1);
  });
});
