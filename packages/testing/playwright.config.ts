import { defineConfig, devices } from "@playwright/test";

/**
 * Multi-account browser tests (spec §42 #17, D-072). They run against the three
 * apps already started (`pnpm dev`, or the production builds) with the seed data,
 * and sign in as every role to try what each must NOT be able to do.
 *
 *   SEED_DEFAULT_PASSWORD=… pnpm e2e
 *
 * Uses the Chrome installed on the machine (no browser download); set
 * E2E_CHANNEL=chromium to use Playwright's own build instead.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    ...devices["Pixel 7"],
    channel: process.env.E2E_CHANNEL ?? "chrome",
    locale: "en-GB",
    trace: "retain-on-failure",
  },
});
