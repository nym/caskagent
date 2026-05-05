import { test, expect } from "@playwright/test";

/**
 * The public Thymeleaf page lives on the backend (:8080) and is proxied through
 * Vite via /a/*. Only assets with is_public=true should be reachable; the seed
 * marks every 1000th cask as public, so asset id 1000 is the canonical fixture.
 * Slugs are computed at seed time, so each test resolves the slug via the API
 * rather than hard-coding the value.
 */
test.describe("public asset page (Thymeleaf SSR)", () => {
  async function slugFor(request: import("@playwright/test").APIRequestContext, id: number) {
    const res = await request.get(`/api/assets/${id}`);
    return (await res.json()).slug as string;
  }

  test("public cask renders with SEO meta", async ({ page, request }) => {
    const slug = await slugFor(request, 1000);
    const res = await page.goto(`/a/${slug}`);
    expect(res?.status()).toBe(200);

    // Server-rendered HTML must include canonical + OG tags for SEO.
    const html = await page.content();
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:title"');

    // QR image is referenced from the page.
    await expect(page.locator('img[alt="QR code linking to this page"]')).toBeVisible();
  });

  test("private cask 404s", async ({ request }) => {
    const slug = await slugFor(request, 1); // not a multiple of 1000 → private
    const res = await request.get(`/a/${slug}`);
    expect(res.status()).toBe(404);
  });

  test("QR endpoint returns a PNG", async ({ request }) => {
    const slug = await slugFor(request, 1000);
    const res = await request.get(`/a/${slug}/qr.png`);
    expect(res.ok()).toBeTruthy();
    expect(res.headers()["content-type"]).toMatch(/^image\/png/);
  });
});
