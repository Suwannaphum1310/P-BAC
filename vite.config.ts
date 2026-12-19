import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, "package.json"), "utf-8"));

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isElectronBuild = mode === "electron";

  return {
    base: isElectronBuild ? "./" : "/",
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version || "1.0.0"),
    },
    server: {
      host: "127.0.0.1",
      port: 5173,
      allowedHosts: true,
    },
    plugins: [
      react(),
      mode === "development" && componentTagger(),
      !isElectronBuild &&
        VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "logo.png", "icons/*.png"],
      devOptions: {
        enabled: true,
        type: "module",
      },
      manifest: {
        id: "/",
        name: "วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)",
        short_name: "P-BAC",
        description:
          "ระบบสารสนเทศและเว็บไซต์อย่างเป็นทางการ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC) ใช้งานได้ทั้งบนเว็บไซต์ PC และ Android",
        theme_color: "#0B132B",
        background_color: "#070C1E",
        display: "standalone",
        display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
        orientation: "any",
        scope: "/",
        start_url: "/",
        lang: "th",
        categories: ["education", "productivity"],
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        shortcuts: [
          {
            name: "พอร์ทัลนักศึกษา",
            short_name: "นักศึกษา",
            description: "เข้าสู่ระบบนักศึกษา ตารางเรียน เกรด และเอกสาร",
            url: "/student-login",
            icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "พอร์ทัลอาจารย์ / แอดมิน",
            short_name: "อาจารย์",
            description: "เข้าสู่ระบบอาจารย์และผู้ดูแลระบบ",
            url: "/login",
            icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "ข่าวสารและกิจกรรม",
            short_name: "ข่าวสาร",
            description: "ติดตามข่าวประชาสัมพันธ์และกิจกรรมวิทยาลัย",
            url: "/news",
            icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "ดาวน์โหลดเอกสาร",
            short_name: "ดาวน์โหลด",
            description: "ดาวน์โหลดเอกสารและคู่มือนักศึกษา",
            url: "/downloads",
            icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,ico,png,svg,jpg,woff2,ttf}"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: "NetworkOnly",
          },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/cdnjs\.cloudflare\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "cdn-assets-cache",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        ...(isElectronBuild
          ? { "virtual:pwa-register": path.resolve(__dirname, "./src/lib/pwaStub.ts") }
          : {}),
      },
    },
  };
});
