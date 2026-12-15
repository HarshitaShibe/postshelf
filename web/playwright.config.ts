import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
// Set E2E_BASE_URL to test an already-running server (e.g. a production build) instead of starting `next dev`.
const EXTERNAL = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  timeout: 180_000,
  // Dev server compiles routes on first visit, which can take a while on a cold start.
  expect: { timeout: 20_000 },
  use: {
    baseURL: EXTERNAL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: EXTERNAL
    ? undefined
    : {
        command: `npm run dev -- --port ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        // Invite emails go to the local stack's Mailpit (SMTP 54325), read back by the tests.
        env: { NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`, SMTP_HOST: "127.0.0.1", SMTP_PORT: "54325", SMTP_FROM: "invites@postshelf.test" },
      },
});
