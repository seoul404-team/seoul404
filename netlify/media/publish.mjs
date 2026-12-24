import { createHash } from "node:crypto";
import { groups, slices } from "./store.mjs";
import { galleryWidth, heroWidth, openPhoto, webPhoto } from "./resize.mjs";

import places from "../../src/features/places/data/places.snapshot.json" with { type: "json" };

const publicIds = new Set(places.filter((p) => p.unlock_game_code === null).map((p) => p.id));
const version = /^[a-f0-9]{32}(?:-[0-9]+)?$/;
const limit = 1000;

function tagOf(value) {
  if (typeof value !== "string") throw new Error("Missing ETag");
  const tag = value.replace(/^"([^"]+)"$/, "$1");
  if (!version.test(tag)) throw new Error("Invalid ETag");
  return tag;
}

async function guest(path, options = {}) {
  const origin = process.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, "");
  const apikey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin) || !/^sb_publishable_[\w-]+$/.test(apikey))
    throw new Error("Missing guest configuration");
  return fetch(origin + path, {
    ...options, headers: { ...options.headers, apikey }, redirect: "error", signal: AbortSignal.timeout(8000),
  });
}

async function publicPlaces() {
  const response = await guest("/rest/v1/places?select=id&unlock_game_code=is.null", {
    headers: { Prefer: "count=exact" },
  });
  if (response.status !== 200) throw new Error("Place lookup failed");
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length) throw new Error("Invalid places");
  const range = rows.length ? `0-${rows.length - 1}/${rows.length}` : "*/0";
  if (response.headers.get("content-range") !== range) throw new Error("Incomplete places");
  const ids = new Set(rows.map((row) => row.id));
  if (ids.size !== rows.length || rows.some((row) => typeof row.id !== "string" || !row.id))
    throw new Error("Invalid place ID");
  return ids;
}

async function storageVersions() {
  const response = await guest("/storage/v1/object/list/place-images", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefix: "", limit, offset: 0, sortBy: { column: "name", order: "asc" } }),
  });
  if (response.status !== 200) throw new Error("Storage listing failed");
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length || rows.length >= limit) throw new Error("Incomplete listing");
  const tags = new Map();
  for (const { name, metadata } of rows) {
    if (typeof name !== "string" || tags.has(name)) throw new Error("Invalid object name");
    if (!name.endsWith(".webp")) continue;
    if (metadata?.mimetype !== "image/webp") throw new Error("Invalid media type");
    tags.set(name, tagOf(metadata.eTag));
  }
  if (!places.some(({ id }) => tags.has(id + ".webp"))) throw new Error("No known photos");
  return tags;
}

export async function versions() {
  const [open, tags] = await Promise.all([publicPlaces(), storageVersions()]);
  const manifest = Object.fromEntries(places.map(({ id }) => [
    id, publicIds.has(id) && !open.has(id) ? null : tags.get(id + ".webp") ?? null,
  ]));
  return manifest;
}

async function optimize(id, tag) {
  const path = "/storage/v1/object/place-images/" + id + ".webp?v=" + tag;
  const response = await guest(path).catch(() => guest(path));
  if (!response.ok || !response.headers.get("content-type")?.startsWith("image/webp")
    || tagOf(response.headers.get("etag")) !== tag) throw Error("Source changed during sync: " + id);
  const source = new Uint8Array(await response.arrayBuffer());
  const image = await openPhoto(source);
  const meta = await image.metadata();
  const ready = meta.format === "webp" && !meta.orientation && Math.max(meta.width, meta.height) <= heroWidth;
  const [hero, sheet] = await Promise.all([
    ready ? source : webPhoto(image, heroWidth).then(file => file.data),
    webPhoto(image, galleryWidth).then(file => file.data),
  ]);
  return { tag, hero, sheet };
}

async function buildGroup(store, key, ids, tags) {
  const current = await store.getWithMetadata(key, { type: "arrayBuffer" });
  const old = current ? slices(current) : new Map();
  const photos = await Promise.all(ids.filter((id) => tags[id]).map(async (id) => {
    const saved = old.get(id);
    const image = saved?.tag === tags[id] ? saved : await optimize(id, tags[id]);
    return { id, ...image };
  }));
  const entries = Object.fromEntries(photos.map(p => [p.id, [p.tag, p.hero.length, p.sheet.length]]));
  const digest = createHash("sha256").update(JSON.stringify(entries)).digest("hex").slice(0, 24);
  const part = key.startsWith("covers-") ? "hero" : "sheet";
  const sizes = Object.fromEntries(photos.map(p => [p.id, p[part].length]));
  const bytes = photos.reduce((n, p) => n + p.hero.length, 0);
  const data = new Blob([...photos.map(p => p.hero), ...photos.map(p => p.sheet)]);
  if (Math.max(bytes, data.size - bytes) > 4_000_000) throw Error("Photo group exceeds response budget");
  const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
  const result = await store.set(key, await data.arrayBuffer(), { metadata: { entries, digest, bytes }, ...condition });
  if (!result.modified) throw Error("Concurrent photo publication");
  return { area: key.split("-")[0], url: "/media/pack/" + key + "/" + digest, sizes };
}

// 최초 등록과 이후 동기화가 같은 경로를 사용한다. 변경되지 않은 원본은 다시 받지 않는다.
export async function publish(store, deadline = Infinity) {
  const existing = await store.getWithMetadata("catalog", { type: "json" });
  const before = existing?.data;
  const tags = await versions();
  const packs = { ...before?.packs };
  const changed = [];
  for (const [key, ids] of groups) {
    if (packs[key] && ids.every(id => before.tags[id] === tags[id])) continue;
    if (Date.now() >= deadline && before) {
      for (const id of ids) tags[id] = before.tags[id];
      continue;
    }
    packs[key] = await buildGroup(store, key, ids, tags);
    changed.push(key);
  }
  if (!changed.length && before && Object.keys(tags).every(id => before.tags[id] === tags[id])) return [];
  const condition = existing ? { onlyIfMatch: existing.etag } : { onlyIfNew: true };
  const result = await store.setJSON("catalog", { tags, packs }, condition);
  if (!result.modified) throw Error("Concurrent catalog publication");
  return ["gallery-catalog", ...changed.map(key => "gallery-" + key)];
}
