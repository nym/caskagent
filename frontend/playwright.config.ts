import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright e2e configuration.
 *
 * Tests assume:
 *   - Spring Boot backend on http://localhost:8080  (run: `just serve` from project root)
 *   - The seed dataset has been loaded             (run: `just seed`     from project root)
 *
 * Vite is started automatically via the `webServer` block below.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "list" : "html",

  // Per-test artifacts (videos, traces, screenshots) go here. This directory
  // is COMMITTED — videos serve as a living demo of the features working.
  outputDir: "./e2e-videos",
  // Don't wipe the directory between runs so we can curate which videos to keep.
  preserveOutput: "always",

  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: {
      mode: "on",
      size: { width: 1280, height: 720 },
    },
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
  ],

  webServer: {
    command: "pnpm dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
