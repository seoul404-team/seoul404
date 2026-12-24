import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { districtPhotos, startGallery } from "./src/features/places/data/firstPhoto.ts";
import snapshot from "./src/features/places/data/places.snapshot.json" with { type: "json" };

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
            groups: [{ name: "place-art", test: /public\/v8\/.*\.(webp|svg)\?inline$/ }],
          },
        },
      },
    },
    plugins: [
      react(),
      {
        name: "guest-photo-start",
        apply: "build",
        transformIndexHtml: {
          order: "pre",
          handler() {
            if (env.NETLIFY !== "true") return;
            const args = JSON.stringify([areas, districtPhotos]).replaceAll("<", "\\u003c");
            return [{ tag: "script", children: `(${startGallery})(...${args})`, injectTo: "head" }];
          },
        },
      },
    ],
  };
});
