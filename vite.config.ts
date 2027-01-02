import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, "package.json"), "utf-8"));

const normalizeBase = (value: string) => {
  let base = (value || "/").trim();
  if (!base.startsWith("/")) base = `/${base}`;
  if (!base.endsWith("/")) base = `${base}/`;
  return base;
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isElectronBuild = mode === "electron";
  // Web builds default to "/" (domain root). Set VITE_BASE_PATH=/P-BAC/ when
  // deploying to a sub-path such as a GitHub Pages project site.
  const webBase = normalizeBase(process.env.VITE_BASE_PATH || "/");

  return {
    base: isElectronBuild ? "./" : webBase,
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
      // The app controls update timing so an active form is never force-reloaded.
      injectRegister: false,
      registerType: "autoUpdate",
      devOptions: {
        enabled: false,
      },
      manifest: {
        id: webBase,
        name: "วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC)",
        short_name: "P-BAC",
        description:
          "ระบบสารสนเทศและเว็บไซต์อย่างเป็นทางการ วิทยาลัยเทคโนโลยีภูเวียงบัณฑิต (P-BAC) ใช้งานได้ทั้งบนเว็บไซต์ PC และ Android",
        theme_color: "#0B132B",
        background_color: "#070C1E",
        display: "standalone",
        display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
        orientation: "any",
        scope: webBase,
        start_url: webBase,
        lang: "th",
        categories: ["education", "productivity"],
        icons: [
          {
            src: `${webBase}icons/icon-192.png`,
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: `${webBase}icons/icon-512.png`,
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: `${webBase}icons/icon-maskable-512.png`,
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
            url: `${webBase}student-login`,
            icons: [{ src: `${webBase}icons/icon-192.png`, sizes: "192x192" }],
          },
          {
            name: "พอร์ทัลอาจารย์ / แอดมิน",
            short_name: "อาจารย์",
            description: "เข้าสู่ระบบอาจารย์และผู้ดูแลระบบ",
            url: `${webBase}login`,
            icons: [{ src: `${webBase}icons/icon-192.png`, sizes: "192x192" }],
          },
          {
            name: "ข่าวสารและกิจกรรม",
            short_name: "ข่าวสาร",
            description: "ติดตามข่าวประชาสัมพันธ์และกิจกรรมวิทยาลัย",
            url: `${webBase}news`,
            icons: [{ src: `${webBase}icons/icon-192.png`, sizes: "192x192" }],
          },
          {
            name: "ดาวน์โหลดเอกสาร",
            short_name: "ดาวน์โหลด",
            description: "ดาวน์โหลดเอกสารและคู่มือนักศึกษา",
            url: `${webBase}downloads`,
            icons: [{ src: `${webBase}icons/icon-192.png`, sizes: "192x192" }],
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff2,ttf}"],
        // Offloaded media (scripts/offload-supabase-media.mjs) can be large; cache
        // it on first view via runtimeCaching instead of precaching on install.
        // Legacy news seed images and non-default hero slides are also fetched
        // on demand so the initial PWA precache stays small on mobile.
        globIgnores: ["media/offloaded/**", "news/**", "hero2.jpg", "hero3.jpg"],
        navigateFallback: `${webBase}index.html`,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          // Media moved out of Supabase into the site's own public/media/offloaded/
          // folder. CacheFirst keeps repeat visits off both Supabase and GitHub Pages.
          {
            urlPattern:
              /\/media\/offloaded\/[^?#]+\.(?:avif|webp|png|jpe?g|gif|svg|pdf|docx?|xlsx?|pptx?|zip|txt|csv)(?:[?#].*)?$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "pbac-offloaded-media-v1",
              cacheableResponse: { statuses: [0, 200] },
              expiration: {
                maxEntries: 300,
                maxAgeSeconds: 60 * 60 * 24 * 365,
                purgeOnQuotaError: true,
              },
            },
          },
          // Public Supabase Storage images: cache in the browser/PWA so repeat
          // views do not consume the project's cached egress quota. Only truly
          // public object URLs are matched; auth, REST, functions, signed/private
          // URLs and videos stay network-only below.
          {
            urlPattern:
              /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/(?:object|render\/image)\/public\/(?:applications|avatars)\/[^?#]+\.(?:avif|webp|png|jpe?g|gif|svg)(?:[?#].*)?$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-public-images-v1",
              cacheableResponse: { statuses: [0, 200] },
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 365,
                purgeOnQuotaError: true,
              },
            },
          },
          // Public documents (PDF/Office files) were previously re-downloaded
          // from Storage on every request.
          {
            urlPattern:
              /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\/object\/public\/applications\/[^?#]+\.(?:pdf|docx?|xlsx?|pptx?|zip|txt|csv)(?:[?#].*)?$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-public-documents-v1",
              cacheableResponse: { statuses: [0, 200] },
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 60,
                purgeOnQuotaError: true,
              },
            },
          },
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
