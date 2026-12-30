import { galleryPhoto, setGalleryPhotoSource } from "./photos";

const cached = new Map<string, { until: number; paths: string[] }>();
const pending = new Map<string, Promise<string[]>>();
const priming = new Map<string, Promise<string[] | undefined>>();

function rememberPaths(id: string, request: Promise<string[]>) {
  const shared = request.then(paths => {
    cached.set(id, { until: Date.now() + 300000, paths });
    return paths;
  }).finally(() => pending.delete(id));
  pending.set(id, shared);
  return shared;
}

async function placeImages() {
  const { getSupabase } = await import("../../../shared/api/supabase");
  return getSupabase().client.from("place_images");
}

async function readStoragePaths(id: string) {
  const { data } = await (await placeImages()).select("object_path")
    .eq("place_id", id).gt("sort_order", 0).order("sort_order")
    .abortSignal(AbortSignal.timeout(10000)).throwOnError();
  return data.map(row => row.object_path as string);
}

async function readCdnPaths(id: string) {
  const transfer = await window.placeGallery?.requestAlbum?.(id);
  if (!transfer || transfer.indexLength > transfer.data.byteLength) return;
  const { data, indexLength } = transfer;
  let entries: unknown;
  try { entries = JSON.parse(new TextDecoder().decode(data.slice(0, indexLength))); }
  catch { return; }
  if (!Array.isArray(entries) || !entries.length || !entries.every(entry =>
    Array.isArray(entry) && entry.length === 3 && typeof entry[0] === "string"
    && /^[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(entry[0]) && entry[0].startsWith(id + "/")
    && typeof entry[1] === "string" && /^[a-f0-9]{32}(?:-\d+)?$/.test(entry[1])
    && Number.isSafeInteger(entry[2]) && entry[2] > 0
  )) return;
  let offset = indexLength;
  if (offset + entries.slice(0, 2).reduce((size, entry) => size + entry[2], 0) !== data.byteLength) return;
  return entries.map(([path, tag, length], index) => {
    const url = "/media/gallery/" + id + "/" + tag + "/" + path.split("/")[1];
    const blob = index < 2 ? new Blob([data.slice(offset, offset + length)], { type: "image/webp" }) : undefined;
    offset += length;
    setGalleryPhotoSource(path, url, blob);
    return path as string;
  });
}

export function galleryPaths(id: string) {
  const fixed = typeof window === "undefined" ? undefined : window.placeGallery?.staticPhotos;
  if (fixed) return Promise.resolve(fixed[id]?.gallery.map(name => "/media/static/" + name) ?? []);
  const entry = cached.get(id);
  if (entry && entry.until > Date.now()) return Promise.resolve(entry.paths);
  const loading = pending.get(id);
  if (loading) return loading;
  const early = priming.get(id) ?? (typeof window === "undefined" ? undefined : readCdnPaths(id));
  return rememberPaths(id, Promise.resolve(early).then(paths => paths ?? readStoragePaths(id)));
}

export function prepareUnlockedGalleryPaths(ids: string[]) {
  if (typeof window !== "undefined" && window.placeGallery?.staticPhotos) return;
  const missing = ids.filter(id => !pending.has(id) && !priming.has(id) && (cached.get(id)?.until ?? 0) <= Date.now());
  if (!missing.length) return;
  const batch = (async () => {
    const { data } = await (await placeImages()).select("place_id,object_path")
      .in("place_id", missing).gt("sort_order", 0).order("sort_order")
      .abortSignal(AbortSignal.timeout(10000)).throwOnError();
    if (data.length >= 1000) throw Error("Incomplete gallery list");
    const byId = new Map<string, string[]>();
    for (const row of data) {
      const paths = byId.get(row.place_id) ?? [];
      paths.push(row.object_path);
      byId.set(row.place_id, paths);
    }
    return byId;
  })();
  for (const id of missing) {
    const paths = batch.then(rows => {
      const result = rows.get(id) ?? [];
      cached.set(id, { until: Date.now() + 300000, paths: result });
      return result;
    }).catch(() => undefined).finally(() => priming.delete(id));
    priming.set(id, paths);
  }
}

export async function prepareGallery(id: string) {
  const paths = await galleryPaths(id).catch(() => []);
  await Promise.all(paths.slice(0, 2).map(galleryPhoto));
}
