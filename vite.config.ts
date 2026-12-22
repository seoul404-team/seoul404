import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { districtPhotos, startGallery, type PhotoPack } from "./src/features/places/data/firstPhoto.ts";
import { buildPhotoPacks } from "./scripts/photoPacks.ts";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", ["VITE_", "NETLIFY"]);
  const origin = env.VITE_SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  let photos: PhotoPack[] = [];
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
        name: "guest-photo-packs",
        apply: "build",
        async buildStart() {
          if (env.NETLIFY !== "true") return;
          if (!origin || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin) || !key || !/^sb_publishable_[\w-]+$/.test(key))
            this.error("Missing Supabase guest configuration");
          photos = await buildPhotoPacks(origin, key, (fileName, source) => {
            this.emitFile({ type: "asset", fileName, source });
          });
        },
        transformIndexHtml: {
          order: "pre",
          handler() {
            if (!photos.length) return;
            const args = JSON.stringify([photos, districtPhotos]).replaceAll("<", "\\u003c");
            return [{ tag: "script", children: `(${startGallery})(...${args})`, injectTo: "head" }];
          },
        },
      },
    ],
  };
});
