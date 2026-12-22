import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { districtPhotos, startFirstPhoto } from "./src/features/places/data/firstPhoto.ts";
import places from "./src/features/places/data/places.snapshot.json" with { type: "json" };

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".");
  const origin = env.VITE_SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  return {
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
        name: "place-photo-start",
        apply: "build",
        // 스타일시트 뒤의 일반 script는 CSS가 올 때까지 실행되지 않는다.
        transformIndexHtml: {
          order: "pre",
          handler() {
            if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin ?? "") || !/^sb_publishable_[\w-]+$/.test(key ?? "")) return;
            const open = places.filter((p) => !p.unlock_game_code).map((p) => p.id);
            const namsan = places.filter((p) => p.area_id === "namsan" && !p.unlock_game_code).map((p) => p.id);
            const args = JSON.stringify([origin, key, districtPhotos, open, namsan]).replaceAll("<", "\\u003c");
            return [
              { tag: "link", attrs: { rel: "preconnect", href: origin, crossorigin: "" }, injectTo: "head-prepend" },
              { tag: "script", children: `(${startFirstPhoto})(...${args})`, injectTo: "head" },
            ];
          },
        },
      },
    ],
  };
});
