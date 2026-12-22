import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4193";

export default defineConfig({
  testDir: "./tests",
  forbidOnly: !!process.env.CI,
  // CI runners have few cores. Locally, use half of them.
  workers: process.env.CI ? 2 : undefined,
  fullyParallel: true,
  projects: [
    { name: "browser", testIgnore: "visual.spec.ts" },
    { name: "visual", testMatch: "visual.spec.ts" },
  ],
  use: {
    baseURL,
    viewport: { width: 1200, height: 1400 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    // Point APP_DIR at another checkout to take reference screenshots of it.
    cwd: process.env.APP_DIR,
    command:
      "pnpm build && pnpm serve --host 127.0.0.1 --port 4193 --strictPort",
    url: baseURL,
    timeout: 120_000,
  },
});
