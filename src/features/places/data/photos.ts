import { byId, places } from "./catalog";

const placeImageBucket = "place-images";
const ttl = 30 * 60_000;
const maxBytes = 8 * 1024 * 1024;
const cache = new Map<string, { blob: Blob; tag?: string; expires: number }>();
const pending = new Map<string, Promise<Blob | undefined>>();
const gallerySources = new Map<string, { url: string; until: number }>();
const versions = new Map<string, string | null>();
const listeners = new Map<string, Set<(removed: boolean) => void>>();
const failed = new Set<string>();
let bytes = 0;
let onPhotoVisible: (() => void) | undefined;

function gallery() {
  return typeof window === "undefined" ? undefined : window.placeGallery;
}

function version(id: string) {
  return versions.has(id) ? versions.get(id) : gallery()?.tags.get(id);
}

function forget(id: string) {
  const entry = cache.get(id);
  if (entry) bytes -= entry.blob.size;
  cache.delete(id);
}

export function evictPhoto(id: string) {
  gallery()?.ready.delete(id);
  forget(id);
}

export function subscribePhoto(id: string, change: (removed: boolean) => void) {
  const group = listeners.get(id) ?? new Set();
  group.add(change);
  listeners.set(id, group);
  onPhotoVisible?.();
  return () => {
    group.delete(change);
    if (!group.size) listeners.delete(id);
  };
}

async function bucket() {
  const { getSupabase } = await import("../../../shared/api/supabase");
  return getSupabase().client.storage.from(placeImageBucket);
}

// 비공개 처리된 순서 0의 경로를 추측하지 않고 공개 목록의 첫 사진을 사용한다.
let covers: Map<string, string> | undefined;
let coversUntil = 0;
let loadingCovers: Promise<Map<string, string>> | undefined;
async function publicCovers(refresh = false) {
  if (loadingCovers) return loadingCovers;
  if (!refresh && covers && Date.now() < coversUntil) return covers;
  loadingCovers = (async () => {
    const { getSupabase } = await import("../../../shared/api/supabase");
    const { data, count } = await getSupabase().client.from("place_images")
      .select("place_id,object_path", { count: "exact" }).order("sort_order")
      .abortSignal(AbortSignal.timeout(10000)).throwOnError();
    if (data.length !== count) throw Error("Incomplete photo list");
    const first = new Map<string, string>();
    for (const row of data) if (!first.has(row.place_id)) first.set(row.place_id, row.object_path);
    covers = first;
    coversUntil = Date.now() + 300000;
    return first;
  })().finally(() => { loadingCovers = undefined; });
  return loadingCovers;
}

async function download(id: string, tag?: string) {
  const base = gallery();
  let data: Blob | null = null;
  if (base?.isPublic(id)) {
    try {
      if (tag === base.tags.get(id)) {
        const image = await base.request(id);
        if (image === null) return;
        if (image) return image;
      } else if (tag) {
        const response = await fetch("/media/photos/" + id + "/" + tag, {
          priority: listeners.has(id) ? "high" : "low", signal: AbortSignal.timeout(8000),
        });
        if ([401, 403, 404, 410].includes(response.status)) return;
        if (response.ok && response.headers.get("content-type")?.startsWith("image/webp"))
          data = await response.blob();
      }
    } catch {
      // CDN 연결 실패 시에도 아래에서 게스트 권한으로 같은 장소 원본을 조회한다.
    }
  }
  if (!data?.size) {
    // 첫 요청 중 버전 목록이 도착해도 실패한 CDN 주소를 다시 거치지 않는다.
    const current = version(id);
    if (current === null || (tag !== undefined && current !== tag)) return;
    tag = current;
    const file = (await publicCovers()).get(id);
    if (!file) return;
    const storage = await bucket();
    const result = tag ? await storage.download(file, { cacheNonce: tag }) : await storage.download(file);
    if (result.error) return;
    data = result.data;
  }
  if (!data?.size || data.type !== "image/webp" || version(id) !== tag) return;
  remember(id, data, ttl, tag);
  return data;
}

function remember(key: string, blob: Blob, lifetime: number, tag?: string) {
  if (blob.size > maxBytes) return;
  forget(key);
  while (bytes + blob.size > maxBytes) forget(cache.keys().next().value!);
  cache.set(key, { blob, tag, expires: Date.now() + lifetime });
  bytes += blob.size;
}

function cachedBlob(key: string, tag?: string) {
  const cached = cache.get(key);
  if (cached && cached.tag === tag && cached.expires > Date.now()) {
    cache.delete(key);
    cache.set(key, cached);
    return cached.blob;
  }
  if (cached) forget(key);
}

export function cachedPhoto(id: string) {
  const base = gallery();
  const tag = version(id);
  if (tag === null) return;
  if (base && tag === base.tags.get(id) && base.ready.has(id)) return base.ready.get(id);
  return cachedBlob(id, tag);
}

export function setGalleryPhotoSource(path: string, url: string, blob?: Blob) {
  if (gallerySources.get(path)?.url !== url) forget(path);
  gallerySources.set(path, { url, until: Date.now() + 300000 });
  if (blob) remember(path, blob, 300000);
}

async function fetchGalleryPhoto(path: string) {
  const source = gallerySources.get(path);
  if (source && source.until > Date.now()) {
    try {
      const response = await fetch(source.url, { signal: AbortSignal.timeout(2500) });
      if (response.ok && response.headers.get("content-type")?.startsWith("image/webp")) {
        const blob = await response.blob();
        if (blob.size) return blob;
      }
    } catch {
      // CDN 장애 중에는 같은 축소본을 Storage에서 읽는다.
    }
  }
  const { data } = await (await bucket()).download(path, {}, { signal: AbortSignal.timeout(10000) });
  if (data?.size && data.type === "image/webp") return data;
}

export function galleryPhoto(path: string): Promise<Blob | undefined> {
  const base = gallery();
  if (base?.staticPhotos) return Promise.resolve(base.request(path)).then(blob => blob ?? undefined);
  const cached = cachedBlob(path);
  if (cached) return Promise.resolve(cached);
  const existing = pending.get(path);
  if (existing) return existing;
  const request = fetchGalleryPhoto(path).then(blob => {
    if (blob) remember(path, blob, 300000);
    return blob;
  }).catch(() => undefined).finally(() => pending.delete(path));
  pending.set(path, request);
  return request;
}

export async function getPlacePhoto(id: string): Promise<Blob | undefined> {
  const tag = version(id);
  if (tag === null || !/^[a-z0-9-]+$/.test(id) || !byId(id)) return;
  const cached = cachedPhoto(id);
  if (cached) return cached;
  const base = gallery();
  if (base?.staticPhotos) {
    const photo = await base.request(id);
    if (photo) failed.delete(id);
    else failed.add(id);
    return photo ?? undefined;
  }
  const key = id + ":" + (tag ?? "");
  const existing = pending.get(key) ?? pending.get(id + ":");
  if (existing) return existing;
  const request = download(id, tag).catch(() => undefined).finally(() => pending.delete(key)).then((blob) => {
    if (version(id) !== tag) return getPlacePhoto(id);
    if (blob) failed.delete(id);
    else failed.add(id);
    return blob;
  });
  pending.set(key, request);
  return request;
}

// 보이는 사진만 새 버전으로 갱신한다.
export function applyPhotoVersions(manifest: unknown) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return;
  for (const [id, tag] of Object.entries(manifest)) {
    if (tag !== null && (typeof tag !== "string" || !/^[a-f0-9]{32}(?:-[0-9]+)?$/.test(tag))) continue;
    const old = version(id);
    if (tag === old && !failed.has(id)) continue;
    if (!byId(id)) continue;
    versions.set(id, tag);
    failed.delete(id);
    forget(id);
    listeners.get(id)?.forEach((change) => change(tag === null));
  }
}

async function localVersions() {
  const [paths, { data }] = await Promise.all([
    publicCovers(true), (await bucket()).listV2({ limit: 1000, with_delimiter: false }),
  ]);
  if (!data?.objects.length || data.hasNext) return;
  const tags = new Map(data.objects.map((row) => [row.name, row.metadata?.eTag?.replace(/^"|"$/g, "")]));
  return Object.fromEntries(places.map(({ id }) => [id, tags.get(paths.get(id) ?? "") ?? null]));
}

export function watchPlacePhotos() {
  const base = gallery();
  let checking = false;
  let stopped = false;
  let last = 0;
  async function refresh(initial?: Promise<unknown>) {
    if (base?.staticPhotos || checking || document.hidden || Date.now() - last < 15000) return;
    checking = true;
    last = Date.now();
    try {
      const result = await (initial ?? (base ? base.versions() : localVersions()));
      if (!stopped) applyPhotoVersions(result);
    } catch {
      // 네트워크가 복구된 뒤 다음 확인에서 재시도한다.
    } finally {
      checking = false;
    }
  }
  const start = () => { void refresh(); };
  onPhotoVisible = start;
  if (base?.initial || listeners.size) void refresh(base?.initial);
  const resume = () => {
    if (document.hidden || (!last && !listeners.size)) return;
    for (const id of failed) {
      if (version(id) !== null) listeners.get(id)?.forEach(change => change(false));
    }
    void refresh();
  };
  const timer = base?.staticPhotos ? undefined : window.setInterval(resume, 300000);
  document.addEventListener("visibilitychange", resume);
  window.addEventListener?.("online", resume);
  return () => {
    stopped = true;
    if (onPhotoVisible === start) onPhotoVisible = undefined;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", resume);
    window.removeEventListener?.("online", resume);
  };
}
