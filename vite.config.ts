import { defineConfig, loadEnv, type Connect } from "vite";
import { fontFiles, fontSection, fontSections, pickerPaths } from "./src/shared/fonts/plan.ts";
import { preloadFonts } from "./src/shared/fonts/entry.ts";
import { common } from "./src/shared/i18n/index.ts";
import { storageKey } from "./src/features/progress/storage/key.ts";
import react from "@vitejs/plugin-react";
import { startGallery } from "./src/features/places/data/firstPhoto.ts";
import snapshot from "./src/features/places/data/places.snapshot.json" with { type: "json" };

// Netlify의 문서 요청 처리와 같은 신호를 개발 서버와 로컬 미리보기에서도 전달한다.
const markHardReload: Connect.NextHandleFunction = (request, response, next) => {
  const { headers } = request as Connect.IncomingMessage & { headers: Record<string, string | undefined> };
  if (headers.accept?.includes("text/html")) {
    // 304 응답에도 값을 명시해 이전 강력 새로고침의 헤더를 재사용하지 않는다.
    const hard = headers["cache-control"]?.includes("no-cache");
    response.setHeader("Server-Timing", hard ? "seoul404-hard-reload" : "seoul404-normal");
  }
  next();
};

export default defineConfig(({ mode }) => {
  let fontBase = "/";
  const env = loadEnv(mode, ".", ["VITE_", "NETLIFY"]);
  const areas = Object.fromEntries(snapshot.filter(p => p.unlock_game_code === null).map(p => [p.id, p.area_id]));
  return {
    define: { __STATIC_DATA__: "null" },
    test: {
      setupFiles: ["./tests/photo-blob.setup.mjs"],
      // 일반 UI 테스트는 스냅샷과 테스트 응답으로 실행하고, 실제 연결은 supabase 모드에서 확인한다.
      env: mode === "test" ? { VITE_SUPABASE_URL: "", VITE_SUPABASE_PUBLISHABLE_KEY: "" } : {},
    },
    build: {
      assetsInlineLimit: file => file.includes("/shared/fonts/files/") ? false : undefined,
      rolldownOptions: {
        output: {
          // 글꼴만 public/_headers의 긴 캐시를 받도록 폴더를 나눈다.
          assetFileNames: ({ originalFileNames }) => originalFileNames.some(name => /shared\/fonts\/files\/|@fontsource/.test(name))
            ? "assets/fonts/[name]-[hash][extname]" : "assets/[name]-[hash][extname]",
          codeSplitting: {
            groups: [{ name: "ui-art", test: /public\/v8\/.*\.(webp|svg)\?inline$/ }],
          },
        },
      },
    },
    plugins: [
      react(),
      {
        name: "preload-fonts",
        configResolved(config) { fontBase = config.base; },
        transformIndexHtml(html, { bundle }) {
          const files: Record<string, string> = {};
          for (const asset of Object.values(bundle ?? {})) {
            if (asset.type === "asset" && asset.fileName.startsWith("assets/fonts/")) {
              files[asset.names[0].replace(/\.woff2$/, "")] = fontBase + asset.fileName;
            }
          }
          const used = new Set(["ko", "ja", "zh"].flatMap(lang =>
            fontSections.flatMap(section => fontFiles(lang, section))));
          const locales = Object.fromEntries(Object.entries(common).map(([name, { lang }]) => [name, lang]));
          const args = [Object.fromEntries([...used].map(name => [name, files[name]])), pickerPaths, locales, storageKey]
            .map(value => JSON.stringify(value)).join(",");
          return html.replace("<!-- font-entry -->", () =>
            bundle ? `<script>(${preloadFonts})(${args},${fontSection},${fontFiles},${JSON.stringify(fontBase)})</script>` : "");
        },
      },
      {
        name: "onboarding-reload",
        configureServer(server) { server.middlewares.use(markHardReload); },
        configurePreviewServer(server) {
          server.middlewares.use(markHardReload);
          if (mode === "static") {
            server.middlewares.use((request, response, next) => {
              const { url } = request as Connect.IncomingMessage & { url?: string };
              if (url?.startsWith("/media/static/"))
                response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
              next();
            });
          }
        },
      },
      {
        name: "guest-photo-start",
        apply: "build",
        transformIndexHtml: {
          order: "pre",
          handler() {
            if (mode === "static" || env.NETLIFY !== "true") return;
            const args = JSON.stringify([areas]).replaceAll("<", "\\u003c");
            return [{ tag: "script", children: `(${startGallery})(...${args})`, injectTo: "head" }];
          },
        },
      },
    ],
  };
});
