import { test, expect } from "@playwright/test";

/**
 * Smoke test: backend reachable through the Vite proxy.
 * Fails fast if Spring Boot is not running on :8080.
 */
test("backend health is UP via vite proxy", async ({ request }) => {
  const res = await request.get("/api/me");
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body).toMatchObject({ id: 1, displayName: "Craig McPeat" });
});
