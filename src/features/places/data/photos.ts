import { places } from "./catalog";

const placeImageBucket = "place-images";
const ttl = 30 * 60_000;
const maxBytes = 8 * 1024 * 1024;
const cache = new Map<string, { blob: Blob; expires: number }>();
const pending = new Map<string, Promise<Blob | undefined>>();
const versions = new Map<string, string | null>();
const listeners = new Map<string, Set<(removed: boolean) => void>>();
const failed = new Set<string>();
let bytes = 0;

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
  return () => {
    group.delete(change);
    if (!group.size) listeners.delete(id);
  };
}

async function bucket() {
  const { getSupabase } = await import("../../../shared/api/supabase");
  return getSupabase().client.storage.from(placeImageBucket);
}

async function download(id: string, tag?: string) {
  const base = gallery();
  if (base?.isPublic(id) && tag === base.tags.get(id)) {
    const image = await base.request(id);
    if (image || !base.tags.has(id)) return image;
    tag = base.tags.get(id);
  }
  let data: Blob | null = null;
  if (tag && base?.isPublic(id)) {
    const response = await fetch("/media/photos/" + id + "/" + tag, {
      priority: listeners.has(id) ? "high" : "low", signal: AbortSignal.timeout(8000),
    });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/webp")) return;
    data = await response.blob();
  } else {
    // 숨은 명소와 로컬 개발 환경은 기존 Storage 읽기 정책을 따른다.
    const storage = await bucket();
    const file = id + ".webp";
    const result = tag ? await storage.download(file, { cacheNonce: tag }) : await storage.download(file);
    if (result.error) return;
    data = result.data;
  }
  if (!data?.size || data.type !== "image/webp" || version(id) !== tag) return;
  if (data.size <= maxBytes) {
    forget(id);
    while (bytes + data.size > maxBytes) forget(cache.keys().next().value!);
    cache.set(id, { blob: data, expires: Date.now() + ttl });
    bytes += data.size;
  }
  return data;
}

export function cachedPhoto(id: string) {
  const base = gallery();
  const tag = version(id);
  if (tag === null) return;
  if (base && tag === base.tags.get(id) && base.ready.has(id)) return base.ready.get(id);
  const cached = cache.get(id);
  if (cached && cached.expires > Date.now()) {
    cache.delete(id);
    cache.set(id, cached);
    return cached.blob;
  }
  if (cached) forget(id);
}

export async function getPlacePhoto(id: string): Promise<Blob | undefined> {
  const tag = version(id);
  if (tag === null || !/^[a-z0-9-]+$/.test(id) || !places.some((p) => p.id === id)) return;
  const cached = cachedPhoto(id);
  if (cached) return cached;
  const key = id + ":" + (tag ?? "");
  const existing = pending.get(key);
  if (existing) return existing;
  const request = download(id, tag).catch(() => undefined).then((blob) => {
    if (version(id) !== tag && blob !== cachedPhoto(id)) return;
    if (blob) failed.delete(id);
    else failed.add(id);
    return blob;
  }).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

// 늦게 도착한 묶음보다 이후 확인한 변경분을 우선한다.
export function applyPhotoVersions(manifest: unknown) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) return;
  const base = gallery();
  const changed: string[] = [];
  for (const [id, tag] of Object.entries(manifest)) {
    if (tag !== null && (typeof tag !== "string" || !/^[a-f0-9]{32}(?:-[0-9]+)?$/.test(tag))) continue;
    const old = version(id);
    if (tag === old && !failed.has(id)) continue;
    if (!places.some((p) => p.id === id)) continue;
    const requested = cache.has(id) || pending.has(id + ":" + (old ?? "")) || failed.has(id);
    versions.set(id, tag);
    failed.delete(id);
    forget(id);
    listeners.get(id)?.forEach((change) => change(tag === null));
    if (tag && (base?.tags.has(id) || requested) && !base?.saveData && !listeners.has(id)) changed.push(id);
  }
  async function worker() {
    while (changed.length) await getPlacePhoto(changed.shift()!);
  }
  void worker();
  void worker();
}

async function localVersions() {
  const { data } = await (await bucket()).list("", { limit: 1000 });
  if (!data?.length || data.length >= 1000) return;
  const tags = new Map(data.map((row) => [row.name, row.metadata?.eTag?.replace(/^"|"$/g, "")]));
  return Object.fromEntries(places.map(({ id }) => [id, tags.get(id + ".webp") ?? null]));
}

export function watchPlacePhotos(initialPins: string[] = []) {
  const base = gallery();
  let checking = false;
  let stopped = false;
  let last = 0;
  async function refresh(initial?: Promise<unknown>) {
    if (checking || document.hidden || Date.now() - last < 15000) return;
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
  // 공개 핀만 미리 준비한다. 로컬에서는 첫 버전 조회 후 같은 버전의 요청을 합친다.
  const pins = places.filter(p => !p.game && !p.visitOnHold && initialPins.includes(p.id));
  if (base && pins.length) base.prioritize(pins[0].area, pins.map(p => p.id));
  const initial = refresh(base?.initial);
  if (!base && pins.length) {
    const queue = pins.values();
    async function warm() {
      await initial;
      for (const p of queue) {
        if (stopped) return;
        if (version(p.id)) await getPlacePhoto(p.id);
      }
    }
    const path = window.location?.pathname;
    const limit = path === "/" || path === "/onboarding" ? 1 : 4;
    for (let i = 0; i < limit; i++) void warm();
  }
  const resume = () => void refresh();
  const timer = window.setInterval(resume, 300000);
  document.addEventListener("visibilitychange", resume);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", resume);
  };
}
