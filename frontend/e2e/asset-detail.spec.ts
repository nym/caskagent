import { test, expect } from "@playwright/test";

test.describe("asset detail page", () => {
  test("renders distillery + region + customer enrichment from seed", async ({ page, request }) => {
    // Seed slugs are now distillery-vintage-kind-volL-n; look up the actual
    // slug for asset id 1 instead of hard-coding.
    const apiRes = await request.get("/api/assets/1");
    const slug = (await apiRes.json()).slug as string;

    await page.goto(`/assets/${slug}`);

    // Title from the seed: "Cask #1"
    await expect(page.getByRole("heading", { name: /Cask #1/ })).toBeVisible({ timeout: 15_000 });

    // Provenance facts block surfaces enrichment fields.
    await expect(page.getByText(/Distillery/i)).toBeVisible();
    await expect(page.getByText(/Vintage/i)).toBeVisible();
    await expect(page.getByText(/Fill ABV/i)).toBeVisible();
  });

  test("API exposes enrichment fields", async ({ request }) => {
    const res = await request.get("/api/assets/1");
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toMatchObject({
      slug: expect.stringMatching(/^[a-z0-9-]+-\d{4}-(whisky|rum)-\d+l-\d+$/),
      kind: expect.stringMatching(/whisky|rum/),
    });
    expect(body.distillery).toBeTruthy();
    expect(body.distillery.regionName).toBeTruthy();
    expect(body.customer).toBeTruthy();
    expect(body.vintage).toEqual(expect.any(Number));
  });
});
