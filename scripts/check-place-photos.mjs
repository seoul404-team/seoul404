import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const requireOptimized = process.argv.includes("--optimized");
const origin = "https://seoul404.netlify.app";
const places = JSON.parse(readFileSync(new URL("../src/features/places/data/places.snapshot.json", import.meta.url)));
const client = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false },
});
const storage = client.storage.from("place-images");

async function decode(bytes, cap) {
  const image = sharp(bytes, { failOn: "error", limitInputPixels: 40_000_000 });
  const { format, width, height } = await image.metadata();
  if (format !== "webp") throw Error("WebP 형식이 아님");
  if (cap && Math.max(width, height) > cap) throw Error("긴 변이 " + cap + "px를 초과합니다.");
  await image.resize(1, 1).raw().toBuffer();
}

async function media(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw Error("HTTP " + response.status);
  return response;
}

// 게스트 읽기만 사용한다. 실패한 장소가 있어도 나머지 파일까지 점검한다.
const failures = [];
async function inspect(items, check) {
  const queue = items.entries();
  async function worker() {
    for (const [id, value] of queue) {
      try { await check(id, value); }
      catch (err) { failures.push(id + " — " + err.message); }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
}

const { data: rows, count } = await client.from("place_images")
  .select("place_id,object_path", { count: "exact" }).throwOnError();
if (rows.length !== count) throw Error("사진 등록 목록의 일부만 수신했습니다.");
const paths = new Map(rows.filter(row => row.object_path === row.place_id + ".webp").map(row => [row.place_id, row.object_path]));
const catalog = new Map(places.map(p => [p.id, p]));
const tags = new Map();
for (let offset = 0; ; offset += 100) {
  const { data, error } = await storage.list("", { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
  if (error || !data) throw Error("게스트 Storage 목록 읽기 실패");
  for (const file of data) tags.set(file.name, file.metadata?.eTag?.replace(/^"|"$/g, ""));
  if (data.length < 100) break;
}
for (const id of paths.keys()) if (!catalog.has(id)) failures.push(id + " — 앱 카탈로그에 없음");
let decoded = 0;
await inspect(catalog, async id => {
  if (paths.get(id) !== id + ".webp") throw Error("DB 파일 연결 누락");
  const path = paths.get(id);
  const tag = tags.get(path);
  if (!tag) throw Error("Storage 버전 누락");
  const { data, error } = await storage.download(path, { cacheNonce: tag });
  if (error || !data) throw Error("게스트 대표 사진 읽기 실패");
  await decode(Buffer.from(await data.arrayBuffer()), requireOptimized ? 960 : undefined);
  decoded++;
});

const extraRows = rows.filter(row => row.object_path !== row.place_id + ".webp");
await inspect(new Map(extraRows.map(row => [row.object_path, row.place_id])), async (path, id) => {
  if (!catalog.has(id) || !path.startsWith(id + "/")) throw Error("추가 사진 장소 연결 오류");
  const { data, error } = await storage.download(path);
  if (error || !data) throw Error("추가 사진 읽기 실패");
  await decode(Buffer.from(await data.arrayBuffer()), requireOptimized ? 640 : undefined);
  decoded++;
});

const manifest = await (await media("/media/versions")).json();
let covers = 0;
let sheets = 0;
await inspect(catalog, async (id, place) => {
  if (place.unlock_game_code !== null) return;
  for (const variant of ["hero", "sheet"]) {
    const response = await media("/media/" + variant + "/" + id);
    if (response.headers.get("x-photo-tag") !== manifest.tags[id]) throw Error(variant + " 버전 불일치");
    await decode(Buffer.from(await response.arrayBuffer()), variant === "hero" ? 960 : 640);
    if (variant === "hero") covers++;
    else sheets++;
  }
});
const published = new Set();
await inspect(new Map(Object.entries(manifest.packs)), async (key, pack) => {
  if (!pack.url.startsWith("/media/pack/") || new URL(pack.url, origin).origin !== origin)
    throw Error("잘못된 묶음 경로");
  const bytes = Buffer.from(await (await media(pack.url)).arrayBuffer());
  let offset = 0;
  for (const [id, size] of Object.entries(pack.sizes)) {
    if (!Number.isSafeInteger(size) || size <= 0 || offset + size > bytes.length)
      throw Error(id + " 묶음 크기 오류");
    try { await decode(bytes.subarray(offset, offset + size)); }
    catch { failures.push(id + " — 배포 사진 디코딩 실패"); }
    if (published.has(id)) failures.push(id + " — 중복 배포");
    published.add(id);
    if (catalog.get(id)?.unlock_game_code !== null) failures.push(id + " — 공개 묶음 대상 밖");
    offset += size;
  }
  if (offset !== bytes.length) throw Error(key + " 묶음 크기 불일치");
});
for (const [id, place] of catalog) {
  if (!manifest.tags[id] || manifest.tags[id] !== tags.get(paths.get(id)))
    failures.push(id + " — Storage와 운영 버전 불일치");
  if (place.unlock_game_code === null && !published.has(id)) failures.push(id + " — 공개 묶음 누락");
}
console.log(`장소 ${catalog.size}곳, DB 등록 ${count}건, Storage 디코딩 ${decoded}장, 운영 상세 ${covers}장·시트 ${sheets}장·공개 묶음 ${published.size}장, 오류 ${failures.length}건`);
if (failures.length) {
  failures.forEach(message => console.error(message));
  process.exitCode = 1;
}
