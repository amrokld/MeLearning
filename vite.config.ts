import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    VitePWA({
      manifest: {
        name: "MeLearnig",
        short_name: "MeLearnig",
        id: "/",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#FAF7F0",
        theme_color: "#00685C",
        icons: [192, 512].flatMap((n) =>
          ["any", "maskable"].map((purpose) => ({
            src: "/" + n + (purpose === "any" ? "" : "-mask") + ".png",
            sizes: n + "x" + n,
            type: "image/png",
            purpose,
          })),
        ),
      },
      workbox: {
        importScripts: ["/push.js"],
        navigateFallbackDenylist: [/^\/api\//, /\./],
        globIgnores: ["course/**"],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin &&
              !url.search &&
              /^\/course\/[a-f0-9]{64}\.mp3$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "MeLearnig-course-v1",
              rangeRequests: true,
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
        globPatterns: ["**/*.{html,js,css,svg,png,mp3,woff2}"],
      },
    }),
  ],
});
