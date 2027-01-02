import { defineConfig } from "@playwright/test";

/**
 * These tests use the finished build and the real test network, so they make
 * accounts, open mandates and strike bargains.
 *
 *   npm run build && npm run test:e2e
 *   BROWSER_CHANNEL=msedge npm run test:e2e      use the Edge that is already installed
 *   BASE_URL=https://… npm run test:e2e          test a site that is already up
 */
const { BASE_URL, BROWSER_CHANNEL, CI } = process.env;
const url = BASE_URL ?? "http://localhost:4173/";

export default defineConfig({
  testDir: "e2e",
  // A strike needs two or three ledgers, and a ledger takes five seconds.
  timeout: 240_000,
  expect: { timeout: 60_000 },
  // Each test makes its own accounts, and its agents have ports of their own.
  workers: 2,
  fullyParallel: true,
  // The public test network is sometimes busy. That is not what is tested here.
  retries: CI ? 2 : 0,
  reporter: CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: url,
    trace: "retain-on-failure",
    ...(BROWSER_CHANNEL ? { channel: BROWSER_CHANNEL } : {}),
  },
  ...(BASE_URL ? {} : { webServer: { command: "npm run preview", url, reuseExistingServer: !CI } }),
});
