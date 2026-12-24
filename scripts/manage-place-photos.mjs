import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { photoUpload } from "./place-photo-upload.mjs";
import places from "../src/features/places/data/places.snapshot.json" with { type: "json" };

async function main() {
  const { values: { apply, hidden }, positionals: [mode, manifest, ...extra] } = parseArgs({
    options: { apply: { type: "boolean" }, hidden: { type: "boolean" } }, allowPositionals: true,
  });
  if (extra.length || (mode === "upload" ? !manifest || hidden : mode !== "backfill" || manifest))
    throw Error("사용법: npm run photos:manage -- upload <manifest.json> [--apply] | backfill [--hidden] [--apply]");
  const origin = process.env.VITE_SUPABASE_URL;
  const key = process.env.SEOUL404_PHOTO_ADMIN_KEY;
  if (!origin || !key || key === process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
    throw Error("VITE_SUPABASE_URL과 서버 전용 SEOUL404_PHOTO_ADMIN_KEY가 필요합니다.");

  const ops = photoUpload(createClient(origin, key, { auth: { persistSession: false } }));
  let count = 0, failed = 0, original = 0, web = 0;
  async function report(path, work) {
    try {
      const sizes = await work();
      count++;
      original += sizes.original;
      web += sizes.web;
      console.log(path + " " + sizes.original + " → " + sizes.web + " B");
    } catch (error) {
      failed++;
      // SDK의 요청 상세에는 운영 환경 정보가 들어갈 수 있으므로 식별자와 제한된 오류 코드만 남긴다.
      const reason = error instanceof Error ? error.message : String(error?.code ?? "Supabase 요청 실패");
      console.error(path + " · " + reason);
    }
  }

  if (mode === "backfill") {
    const hiddenIds = places.filter(place => place.unlock_game_code !== null).map(place => place.id);
    for await (const row of ops.rows(hidden ? hiddenIds : undefined)) await report(row.object_path, () => ops.backfill(row, apply));
  } else {
    const entries = JSON.parse(await readFile(manifest, "utf8"));
    if (!Array.isArray(entries) || !entries.length) throw Error("사진 등록 배열이 비어 있습니다.");
    const used = new Set();
    const files = entries.map(({ file, placeId, order, slug, sourceUrl }) => {
      if (typeof file !== "string" || file.length === 0 || !places.some(place => place.id === placeId) ||
        !Number.isSafeInteger(order) || order < 0 || order > 2147483647 ||
        (order > 0 && (typeof slug !== "string" || !/^[a-z0-9-]+$/.test(slug))) ||
        typeof sourceUrl !== "string" || !/^https?:\/\//.test(sourceUrl))
        throw Error("사진 등록 항목에 파일, 장소 ID, 순서, 이름 또는 출처 오류가 있습니다.");
      const path = order === 0 ? placeId + ".webp" : placeId + "/" + slug + ".webp";
      const slot = placeId + ":" + order;
      if (used.has(slot) || used.has(path)) throw Error("같은 장소 순서 또는 파일 경로가 두 번 등록돼 있습니다.");
      used.add(slot);
      used.add(path);
      return { file: resolve(dirname(manifest), file), row: {
        place_id: placeId, sort_order: order, object_path: path, source_url: sourceUrl,
      } };
    });
    for (const { file, row } of files) {
      await report(row.object_path, async () => ops.upload(row, await readFile(file), apply));
    }
  }
  if (!count && !failed) throw Error("처리할 사진이 없습니다.");
  console.log(`${apply ? "저장" : "미리 검사"} ${count}장 · 실패 ${failed}장 · ${original} → ${web} B`);
  if (failed) process.exitCode = 1;
}
main().catch(error => {
  console.error(error instanceof Error ? error.message : "Supabase 요청 실패");
  process.exitCode = 1;
});
