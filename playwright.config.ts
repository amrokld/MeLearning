import { defineConfig } from "@playwright/test";
export default defineConfig({
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  workers: 1,
  webServer: { command: "npm run preview", url: "http://localhost:4173" },
  use: {
    baseURL: "http://localhost:4173",
    colorScheme: "light",
    viewport: { width: 390, height: 844 },
  },
});
