import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 150000,
  outputDir: ".cache/tests",
  use: {
    baseURL: "http://127.0.0.1:8026",
    channel: "chrome",
    viewport: { width: 1440, height: 980 },
  },
  webServer: {
    command: "python3 -m http.server 8026 --bind 127.0.0.1 --directory pages",
    url: "http://127.0.0.1:8026",
    stdout: "ignore",
    stderr: "ignore",
  },
});
