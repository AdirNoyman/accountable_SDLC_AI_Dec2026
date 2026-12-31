import { defineConfig } from "@playwright/test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { API_PORT, BASE, DB_FILE, WEB_PORT } from "./ports";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  outputDir: "./test-results",
  workers: 1, // every spec shares one temporary database
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: [["list"]],
  use: {
    baseURL: BASE,
    channel: "chrome", // the installed Google Chrome
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce", // charts draw at once, so screenshots are steady
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `uv run uvicorn app.asgi:app --port ${API_PORT}`,
      cwd: resolve(root, "backend"),
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      reuseExistingServer: false,
      env: { ACCOUNTABLE_DB: DB_FILE, ACCOUNTABLE_ENABLE_RESET: "1" },
      timeout: 60_000,
    },
    {
      command: "npm run dev --workspace frontend",
      cwd: root,
      url: BASE,
      reuseExistingServer: false,
      env: { ACCOUNTABLE_API: `http://127.0.0.1:${API_PORT}`, ACCOUNTABLE_WEB_PORT: String(WEB_PORT) },
      timeout: 60_000,
    },
  ],
});
