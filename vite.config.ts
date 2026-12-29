import { defineConfig, loadEnv, type Connect } from "vite";
import { entryScopes, fontFiles, fontScope } from "./src/shared/i18n/fonts/plan.ts";
import { activateEntryFonts, createFontDelivery } from "./src/shared/i18n/fonts/stylesheets.ts";
import { preloadEntryFonts } from "./src/shared/i18n/fonts/entry.ts";
import { common } from "./src/shared/i18n/index.ts";
import { storageKey } from "./src/features/progress/storage/key.ts";
import { prepareEmbeddedFonts } from "./src/shared/i18n/fonts/prepare.ts";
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
  const env = loadEnv(mode, ".", ["VITE_", "NETLIFY"]);
  const areas = Object.fromEntries(snapshot.filter(p => p.unlock_game_code === null).map(p => [p.id, p.area_id]));
  return {
    test: {
      setupFiles: ["./tests/photo-blob.setup.mjs"],
      // 일반 UI 테스트는 스냅샷과 테스트 응답으로 실행하고, 실제 연결은 supabase 모드에서 확인한다.
      env: mode === "test" ? { VITE_SUPABASE_URL: "", VITE_SUPABASE_PUBLISHABLE_KEY: "" } : {},
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [{ name: "ui-art", test: /public\/v8\/.*\.(webp|svg)\?inline$/ }],
          },
        },
      },
    },
    plugins: [
      react(),
      {
        name: "decode-embedded-fonts",
        transformIndexHtml(html, { bundle }) {
          const files: Record<string, string> = {};
          for (const asset of Object.values(bundle ?? {})) {
            if (asset.type !== "asset" || !asset.fileName.endsWith(".css")) continue;
            const name = asset.names.find(name => /^(?:welcome|(?:shared-|profile-|travel-|activity-|map-|room-)?(?:core|ja|zh))\.css$/.test(name));
            if (name) files[name.slice(0, -4)] = "/" + asset.fileName;
          }
          const locales = Object.fromEntries(Object.entries(common).map(([name, { lang }]) => [name, lang]));
          const args = [files, entryScopes, locales, storageKey].map(value => JSON.stringify(value)).join(",");
          const hint = bundle ? `(${preloadEntryFonts})(${args},${fontScope},${fontFiles});` : "";
          // Run before render-blocking CSS so document and route fonts download together.
          return {
            html: html.replace("<!-- font-entry -->", () => `<script>${hint}(${prepareEmbeddedFonts})()</script>`),
            tags: bundle ? [{ tag: "script", children: `(${activateEntryFonts})(${createFontDelivery});`, injectTo: "head" }] : [],
          };
        },
      },
      {
        name: "onboarding-reload",
        configureServer(server) { server.middlewares.use(markHardReload); },
        configurePreviewServer(server) { server.middlewares.use(markHardReload); },
      },
      {
        name: "guest-photo-start",
        apply: "build",
        transformIndexHtml: {
          order: "pre",
          handler() {
            if (env.NETLIFY !== "true") return;
            const args = JSON.stringify([areas]).replaceAll("<", "\\u003c");
            return [{ tag: "script", children: `(${startGallery})(...${args})`, injectTo: "head" }];
          },
        },
      },
    ],
  };
});
