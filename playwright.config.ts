import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "**/*.spec.ts",
  timeout: 60000,
  use: {
    baseURL: "http://localhost:3000",
    headless: true,
    channel: "msedge",
    launchOptions: { args: ["--host-resolver-rules=MAP localhost 127.0.0.1"] },
    screenshot: "only-on-failure",
  },
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
});
