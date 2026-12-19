import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3128";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3128",
    url: baseURL,
  },
});
