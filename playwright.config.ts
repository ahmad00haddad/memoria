import { defineConfig } from "@playwright/test";
import { BASE, PORT, devEnv } from "./tests/e2e/env.mjs";

// متصفح Edge المثبّت على الجهاز، فلا تنزيل لمتصفح ثانٍ. قاعدة التطوير فقط (tests/e2e/env.mjs).
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  snapshotPathTemplate: "tests/e2e/shots/themes/{arg}{ext}",
  updateSnapshots: process.env.E2E_BASELINE === "1" ? "all" : "none",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  use: {
    baseURL: BASE,
    channel: "msedge",
    locale: "ar-JO",
    timezoneId: "Asia/Amman",
    serviceWorkers: "block",
    viewport: { width: 1280, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "flows", testIgnore: /visual\.spec/ },
    { name: "visual", testMatch: /visual\.spec/ },
  ],
  webServer: {
    // vite dev فقط: النسخة المبنية تقرأ wrangler.jsonc وفيه قاعدة الإنتاج
    command: `npx vite dev --port ${PORT} --strictPort`,
    url: `${BASE}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
    stderr: process.env.E2E_LOG ? "pipe" : "ignore",
    env: devEnv() as Record<string, string>,
  },
});
