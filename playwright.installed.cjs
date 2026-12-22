module.exports = {
  testDir: "./installed-tests",
  workers: 1,
  timeout: 95000,
  outputDir: ".cache/installed-results",
  use: { channel: "chrome", baseURL: "http://127.0.0.1:8034" },
  webServer: {
    command: "python -m uvicorn server:app --host 127.0.0.1 --port 8034",
    url: "http://127.0.0.1:8034/api/status",
    timeout: 90000,
  },
};
