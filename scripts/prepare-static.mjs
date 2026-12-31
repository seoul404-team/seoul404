import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { photoHash, photoUpload } from "./place-photo-upload.mjs";
import { selectStaticPhotos, sourceKey } from "./static-photo-selection.mjs";
import { guest, optimize, tagOf } from "../netlify/media/publish.mjs";
import { openPhoto, webPhoto, heroWidth, galleryWidth } from "../netlify/media/resize.mjs";
import places from "../src/features/places/data/places.snapshot.json" with { type: "json" };
import contacts from "../src/features/my/data/embassy.snapshot.json" with { type: "json" };

const root = ".static";
const media = root + "/media";
const manifest = root + "/manifest.json";
const catalog = new Map(places.map(place => [place.id, place]));
const hash = bytes => createHash("sha256").update(bytes).digest("hex").slice(0, 24);

async function read(path, options) {
  const response = await guest(path, options);
  if (!response.ok) throw Error("조회 실패 " + path + " " + response.status);
  const rows = await response.json();
  const range = response.headers.get("content-range");
  if (range && !range.endsWith("/*") && !range.endsWith("/" + rows.length))
    throw Error("목록 일부만 수신 " + path);
  return rows;
}

async function workers(items, task) {
  const queue = items.values();
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (const item of queue) await task(item);
  }));
}

async function dataSnapshot() {
  const [rows, rules, points] = await Promise.all([
    read("/rest/v1/places?select=" + Object.keys(places[0]).filter(k => !["tip", "lock_hint"].includes(k)).join(","), { headers: { Prefer: "count=exact" } }),
    read("/rest/v1/rpc/seoul404_discovery_rules"),
    read("/rest/v1/rpc/seoul404_map_points"),
  ]);
  if (rows.length !== catalog.size || new Set(rows.map(row => row.id)).size !== catalog.size)
    throw Error("장소 목록과 앱 버전이 다릅니다.");
  for (const row of rows) {
    const place = catalog.get(row.id);
    // 기존 카탈로그는 이전 게임 번호를 현재 번호로 변환한다.
    if (!place || Object.keys(row).some(key => key !== "unlock_game_code" && place[key] !== row[key])
      || Boolean(place.unlock_game_code) !== Boolean(row.unlock_game_code))
      throw Error("장소 정보 불일치 " + row.id);
  }
  for (const list of [rules, points]) {
    if (!list.length || new Set(list.map(row => row.id)).size !== list.length || list.some(row => !catalog.has(row.id)))
      throw Error("지도 또는 분류 목록 오류");
  }
  if (rules.some(r => !Array.isArray(r.tags) || ![1, 2, 3].includes(r.min_stars))
    || points.some(p => !Number.isFinite(p.lat) || !Number.isFinite(p.lng))) throw Error("분류 또는 좌표 오류");
  const phones = { ...contacts };
  await workers(Object.keys(contacts), async code => {
    const rows = await read("/rest/v1/rpc/seoul404_embassy_contacts?p_iso2=" + code
      + "&select=purpose,channel,phone&order=purpose.desc,channel.desc&limit=1");
    if (rows.length) phones[code] = rows[0].phone.trim();
    if (!phones[code]) throw Error("연락처 누락 " + code);
  });
  return { rules, points, phones, checkedAt: new Date().toISOString() };
}

async function registrations() {
  const rows = await read("/rest/v1/place_images?select=place_id,object_path,sort_order&order=place_id.asc,sort_order.asc&limit=1000",
    { headers: { Prefer: "count=exact" } });
  const { objects, hasNext } = await read("/storage/v1/object/list-v2/place-images", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ limit: 1000, with_delimiter: false }),
  });
  const tags = new Map(objects.map(file => [file.name, tagOf(file.metadata.eTag)]));
  if (hasNext || tags.size !== rows.length || new Set(rows.map(row => row.object_path)).size !== rows.length)
    throw Error("사진 목록 불일치");
  for (const { place_id: id, object_path: path } of rows) {
    if (!catalog.has(id) || !tags.has(path) || !(path === id + ".webp" ||
      (path.startsWith(id + "/") && /^[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(path))))
      throw Error("사진 연결 오류 " + path);
  }
  for (const { id } of places) if (!tags.has(id + ".webp")) throw Error("대표 사진 누락 " + id);
  const selection = selectStaticPhotos(rows);
  return places.flatMap(({ id }) => {
    const { cover, gallery } = selection.get(id);
    return [cover, ...gallery].map(({ object_path: path, sort_order }) => {
      const hero = path === cover.object_path;
      const tag = tags.get(path);
      return { id, path, tag, hero, sort_order, key: sourceKey(path, tag, hero && sort_order > 0) };
    });
  });
}

async function save(bytes, cap) {
  const image = await openPhoto(bytes);
  const { format, width, height } = await image.metadata();
  if (format !== "webp" || Math.max(width, height) > cap) throw Error("사진 형식 또는 크기 오류");
  await image.resize(1, 1).raw().toBuffer();
  const name = hash(bytes) + ".webp";
  await writeFile(media + "/" + name, bytes);
  return name;
}

async function originalPhotos() {
  const key = process.env.SEOUL404_PHOTO_ADMIN_KEY;
  if (!key || key === process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
    throw Error("새 대표 사진을 만들려면 .env.photos.local의 서버 전용 키가 필요합니다.");
  const client = createClient(process.env.VITE_SUPABASE_URL, key, { auth: { persistSession: false } });
  const records = new Map();
  for await (const row of photoUpload(client).rows()) records.set(row.object_path, row);
  return { records, originals: client.storage.from("place-image-originals") };
}

let originalsRequest;
async function promotedPhoto({ id, path, sort_order }, sheet) {
  const { records, originals } = await (originalsRequest ??= originalPhotos());
  const row = records.get(path);
  const original = row?.original_path;
  const digest = original?.match(/\/([a-f0-9]{64})\.[a-z]+$/)?.[1];
  if (!digest || !original.startsWith(path + "/") || row.place_id !== id ||
    row.sort_order !== sort_order || photoHash(sheet) !== row.sha256)
    throw Error("대표 사진 원본 연결 오류 " + path);
  const { data, error } = await originals.download(original, {}, { signal: AbortSignal.timeout(30000) });
  if (error || !data) throw Error("대표 사진 원본 조회 실패 " + path);
  const bytes = Buffer.from(await data.arrayBuffer());
  if (photoHash(bytes) !== digest) throw Error("대표 사진 원본 해시 오류 " + path);
  const large = await webPhoto(await openPhoto(bytes), heroWidth);
  const hero = await save(large.data, heroWidth);
  return catalog.get(id).unlock_game_code ? [hero] : [hero, await save(sheet, galleryWidth)];
}

async function download(row) {
  const { id, path, tag, hero } = row;
  const hidden = Boolean(catalog.get(id).unlock_game_code);
  if (hero && path === id + ".webp" && !hidden) {
    const { hero: large, sheet } = await optimize(id, tag);
    return [await save(large, heroWidth), await save(sheet, galleryWidth)];
  }
  const response = await guest("/storage/v1/object/place-images/" + path + "?v=" + tag, { signal: AbortSignal.timeout(15000) });
  if (!response.ok || tagOf(response.headers.get("etag")) !== tag) throw Error("장소 사진 오류 " + path);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (hero && path !== id + ".webp") return promotedPhoto(row, bytes);
  const image = await openPhoto(bytes);
  const cap = hero ? heroWidth : galleryWidth;
  const { width, height, format } = await image.metadata();
  if (format !== "webp") throw Error("WebP 형식 오류 " + path);
  const output = Math.max(width, height) > cap ? (await webPhoto(image, cap)).data : bytes;
  return [await save(output, cap)];
}

await mkdir(media, { recursive: true });
const rows = await registrations();
const files = {};
const failures = [];
await workers(rows, async row => {
  const key = root + "/" + row.key + ".json";
  try {
    const names = JSON.parse(await readFile(key, "utf8"));
    for (const name of names) {
      if (hash(await readFile(media + "/" + name)) + ".webp" !== name) throw Error("해시 불일치");
    }
    files[row.path] = names;
    return;
  } catch {
    // 이전에 검증한 전송본이 없을 때만 새로 받는다.
  }
  try {
    files[row.path] = await download(row);
    await writeFile(key, JSON.stringify(files[row.path]));
  } catch (error) {
    failures.push(row.path + " " + error.message);
  }
});
if (failures.length) throw Error(failures.length + "건 실패 " + failures.slice(0, 5).join(", "));
const photos = Object.fromEntries(places.map(({ id }) => {
  const [cover, ...extras] = rows.filter(row => row.id === id);
  const [hero, sheet = hero] = files[cover.path];
  return [id, { hero, sheet, gallery: extras.map(row => files[row.path][0]) }];
}));
const data = await dataSnapshot();
if (JSON.stringify(rows) !== JSON.stringify(await registrations())) throw Error("준비 중 사진 목록 변경");
const sources = Object.fromEntries(rows.map(row => [row.key, files[row.path]]));
await writeFile(manifest + ".tmp", JSON.stringify({ photos, sources, ...data }));
await rename(manifest + ".tmp", manifest);
console.log("장소", places.length, "사진", rows.length, "분류", data.rules.length, "좌표", data.points.length, "연락처", Object.keys(data.phones).length);
