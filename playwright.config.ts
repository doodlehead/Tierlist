import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4193";

export default defineConfig({
  testDir: "./tests",
  forbidOnly: !!process.env.CI,
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL,
    viewport: { width: 1200, height: 1400 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command:
      "pnpm build && pnpm serve --host 127.0.0.1 --port 4193 --strictPort",
    url: baseURL,
    timeout: 120_000,
  },
});
