import { verifyPhoto } from "../netlify/media/release.mjs";
import { appendFile, readFile, writeFile, mkdir } from "node:fs/promises";
import { pagesArt, pagesBase, preparePages } from "./pages.mjs";
import { build } from "vite";
import { storageKey } from "../src/features/progress/storage/key.ts";
import { startGallery } from "../src/features/places/data/firstPhoto.ts";
import places from "../src/features/places/data/places.snapshot.json" with { type: "json" };

const { photos, rules, points, phones } = JSON.parse(await readFile(".static/manifest.json", "utf8"));
if (Object.keys(photos).length !== places.length || places.some(p => !photos[p.id]))
  throw Error("정적 사진과 장소 목록이 다릅니다.");
const required = new Map(rules.map(rule => [rule.id, rule.min_stars]));
for (const { id, unlock_game_code: code } of places) {
  if (code) photos[id].unlock = [code, required.get(id) ?? 1];
}
const areas = Object.fromEntries(places.filter(p => !p.unlock_game_code).map(p => [p.id, p.area_id]));
const files = new Set(Object.values(photos).flatMap(p => [p.hero, p.sheet, ...p.gallery]));
const pages = process.argv.includes("--pages");
const base = pages ? pagesBase : "/";
const output = pages ? "dist-pages" : "dist-static";

await build({
  base,
  mode: "static",
  build: { outDir: output },
  define: { __STATIC_DATA__: JSON.stringify({ rules, points, phones }) },
  plugins: [pages && pagesArt, {
    name: "static-photo-start",
    transformIndexHtml: {
      order: "pre",
      handler() {
        const args = JSON.stringify([areas, photos, storageKey, base]).replaceAll("<", "\\u003c");
        return [{ tag: "script", children: `(${startGallery})(...${args})`, injectTo: "head" }];
      },
    },
  }],
});

await appendFile(output + "/_headers", "\n/media/static/*\n  Cache-Control: public, max-age=31536000, immutable\n");
const target = output + "/media/static";
await mkdir(target, { recursive: true });
for (const name of files) {
  if (!/^[a-f0-9]{24}\.webp$/.test(name)) throw Error("잘못된 사진 경로");
  const bytes = await readFile(".static/media/" + name);
  verifyPhoto(name, bytes);
  await writeFile(target + "/" + name, bytes);
}
console.log("정적 사진", files.size, "개 검증 완료");
if (pages) await preparePages(output);
