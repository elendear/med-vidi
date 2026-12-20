import { defineConfig } from "@playwright/test";
const baseURL = process.env.TRACE_URL || "http://127.0.0.1:3200";
export default defineConfig({
  testDir: "./tests",
  workers: 2,
  timeout: 45000,
  use: {
    channel: process.env.TRACE_CHROME === "1" ? "chrome" : undefined,
    baseURL,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: process.env.TRACE_URL
    ? undefined
    : {
        command: "pnpm start -H 127.0.0.1 -p 3200",
        url: baseURL,
        reuseExistingServer: true,
      },
});
