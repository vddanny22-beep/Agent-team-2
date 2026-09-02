import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";
import { API_URL, E2E_DATABASE_URL, WEB_URL } from "./e2e/env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const apiPort = new URL(API_URL).port;
const webPort = new URL(WEB_URL).port;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm run dev -w apps/api",
      cwd: repoRoot,
      env: {
        ...process.env,
        DATABASE_URL: E2E_DATABASE_URL,
        PORT: apiPort,
        JWT_ACCESS_SECRET: "e2e-access-secret",
        JWT_REFRESH_SECRET: "e2e-refresh-secret",
        E2E_TEST_LOGIN: "true",
        NODE_ENV: "development",
      },
      url: `${API_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: "pipe",
    },
    {
      command: `npm run dev -w apps/web -- --port ${webPort} --strictPort`,
      cwd: repoRoot,
      env: {
        ...process.env,
        VITE_API_BASE_URL: API_URL,
        VITE_GOOGLE_CLIENT_ID: "",
      },
      url: WEB_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: "pipe",
    },
  ],
  projects: [{ name: "chromium", use: { browserName: "chromium", viewport: { width: 1280, height: 800 } } }],
});
