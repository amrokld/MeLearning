import { defineConfig } from "@playwright/test";
export default defineConfig({
  webServer: { command: "npm run preview", url: "http://localhost:4173" },
  use: {
    baseURL: "http://localhost:4173",
    channel: "msedge",
    viewport: { width: 390, height: 844 },
  },
});
