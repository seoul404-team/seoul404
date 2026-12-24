import { createHash } from "node:crypto";
import { guest, publicPlaces, tagOf } from "./publish.mjs";
import { groupOf } from "./store.mjs";

const pageSize = 1000;
const blobKey = id => "album-" + id;
const cacheTag = id => "gallery-" + blobKey(id);
const webpPath = /^[a-z0-9-]+\/[a-z0-9-]+\.webp$/;

async function registeredPhotos() {
  const albums = new Map();
  for (let offset = 0; ; offset += pageSize) {
    const response = await guest("/rest/v1/place_images?select=place_id,object_path&sort_order=gt.0"
      + "&order=place_id.asc,sort_order.asc&limit=" + pageSize + "&offset=" + offset);
    if (!response.ok) throw Error("Gallery registration lookup failed");
    const rows = await response.json();
    for (const { place_id: id, object_path: path } of rows) {
      if (!webpPath.test(path) || !path.startsWith(id + "/")) throw Error("Invalid gallery path");
      if (!groupOf.has(id)) continue;
      const paths = albums.get(id) ?? new Set();
      paths.add(path);
      albums.set(id, paths);
    }
    if (rows.length < pageSize) return albums;
  }
}

async function galleryVersions() {
  const tags = new Map();
  const cursors = new Set();
  let cursor;
  for (;;) {
    const response = await guest("/storage/v1/object/list-v2/place-images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ limit: pageSize, with_delimiter: false, cursor }),
    });
    if (!response.ok) throw Error("Gallery storage listing failed");
    const { objects, hasNext, nextCursor } = await response.json();
    if (!Array.isArray(objects) || typeof hasNext !== "boolean") throw Error("Invalid gallery storage listing");
    for (const { name, metadata } of objects) {
      if (!webpPath.test(name) || metadata?.mimetype !== "image/webp") continue;
      if (tags.has(name)) throw Error("Duplicate gallery object");
      tags.set(name, tagOf(metadata.eTag));
    }
    if (!hasNext) return tags;
    if (!nextCursor || cursors.has(nextCursor)) throw Error("Incomplete gallery storage listing");
    cursors.add(nextCursor);
    cursor = nextCursor;
  }
}

function storedFiles({ data, metadata }) {
  const files = new Map();
  let offset = 0;
  for (const [path, tag, length] of metadata.entries) {
    files.set(path, { tag, data: new Uint8Array(data, offset, length) });
    offset += length;
  }
  if (offset !== data.byteLength) throw Error("Incomplete gallery content");
  return files;
}

async function readPhoto(path, tag, deadline) {
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw Error("Gallery sync budget used");
  const response = await guest("/storage/v1/object/place-images/" + path + "?v=" + tag, {
    signal: AbortSignal.timeout(Math.min(remaining, 8000)),
  });
  if (!response.ok || !response.headers.get("content-type")?.startsWith("image/webp")
      || tagOf(response.headers.get("etag")) !== tag) throw Error("Gallery photo changed during sync");
  const bytes = await response.arrayBuffer();
  if (!bytes.byteLength) throw Error("Empty gallery photo");
  return bytes;
}

async function writeAlbum(store, id, revision, desired, deadline) {
  const key = blobKey(id);
  const current = await store.getWithMetadata(key, { type: "arrayBuffer" });
  if (current?.metadata.revision === revision) return;
  const existing = current ? storedFiles(current) : new Map();
  const files = [];
  for (let offset = 0; offset < desired.length; offset += 4) {
    files.push(...await Promise.all(desired.slice(offset, offset + 4).map(([path, tag]) => {
      const old = existing.get(path);
      return old?.tag === tag ? old.data : readPhoto(path, tag, deadline);
    })));
  }
  const entries = desired.map(([path, tag], index) => [path, tag, files[index].byteLength]);
  const data = await new Blob(files).arrayBuffer();
  const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
  const result = await store.set(key, data, { ...condition, metadata: { revision, entries } });
  if (!result.modified) throw Error("Concurrent gallery publication");
}

export async function publishAlbums(store, deadline = Infinity) {
  const [open, registered, tags, catalog] = await Promise.all([
    publicPlaces(), registeredPhotos(), galleryVersions(), store.getWithMetadata("albums", { type: "json" }),
  ]);
  const before = catalog?.data ?? {};
  const revisions = { ...before };
  const changed = [];
  const ids = [...new Set([...Object.keys(before), ...registered.keys()])];
  for (let offset = 0; offset < ids.length && Date.now() < deadline; offset += 4) {
    await Promise.all(ids.slice(offset, offset + 4).map(async id => {
      const paths = groupOf.has(id) && open.has(id) ? registered.get(id) ?? [] : [];
      const ordered = [...paths];
      if (ordered.some(path => !tags.has(path))) return;
      const desired = ordered.map(path => [path, tags.get(path)]);
      if (!before[id] && !desired.length) return;
      const revision = createHash("sha256").update(JSON.stringify(desired)).digest("hex");
      if (before[id] === revision) return;
      try {
        await writeAlbum(store, id, revision, desired, deadline);
        revisions[id] = revision;
        changed.push(cacheTag(id));
      } catch (error) {
        console.warn("Gallery sync will retry", id, error.message);
      }
    }));
  }
  if (!changed.length) return changed;
  const condition = catalog ? { onlyIfMatch: catalog.etag } : { onlyIfNew: true };
  const result = await store.setJSON("albums", revisions, condition);
  if (!result.modified) console.warn("Concurrent gallery catalogue publication");
  return changed;
}
