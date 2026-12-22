import { getSupabase } from "../../../shared/api/supabase";
import { places } from "./catalog";

const placeImageBucket = "place-images";
const ttl = 30 * 60_000;

// 요약 → 상세 이동 시 같은 사진은 재사용하고 큰 파일이 메모리에 계속 쌓이지 않게 한다.
const maxBytes = 8 * 1024 * 1024;
const cache = new Map<string, { blob: Blob; expires: number }>();
const pending = new Map<string, Promise<Blob | undefined>>();
let bytes = 0;

export function evictPhoto(id: string) {
  if (typeof window !== "undefined") window.placeGallery?.ready.delete(id);
  const entry = cache.get(id);
  if (entry) bytes -= entry.blob.size;
  cache.delete(id);
}

async function download(placeId: string) {
  try {
    const packed = typeof window !== "undefined" && window.placeGallery?.request(placeId);
    if (packed) {
      const image = await packed;
      if (image) return image;
    }
    // 신규·게임 해금 장소 또는 묶음 수신 실패 시 등록된 Storage 객체만 요청한다.
    const { client } = getSupabase();
    const { data, error } = await client.storage.from(placeImageBucket).download(placeId + ".webp");
    if (error || !data || !data.size || data.type !== "image/webp") return undefined;
    const expires = Date.now() + ttl;
    if (data.size <= maxBytes) {
      while (bytes + data.size > maxBytes) evictPhoto(cache.keys().next().value!);
      cache.set(placeId, { blob: data, expires });
      bytes += data.size;
    }
    return data;
  } catch {
    return undefined;
  }
}

export function cachedPhoto(placeId: string) {
  const packed = typeof window !== "undefined" && window.placeGallery?.ready.get(placeId);
  if (packed) return packed;
  const cached = cache.get(placeId);
  if (cached && cached.expires > Date.now()) {
    cache.delete(placeId);
    cache.set(placeId, cached);
    return cached.blob;
  }
  if (cached) evictPhoto(placeId);
}

export async function getPlacePhoto(placeId: string): Promise<Blob | undefined> {
  if (!/^[a-z0-9-]+$/.test(placeId) || !places.some((p) => p.id === placeId)) return undefined;
  const cached = cachedPhoto(placeId);
  if (cached) return cached;
  const existing = pending.get(placeId);
  if (existing) return existing;
  const request = download(placeId).finally(() => pending.delete(placeId));
  pending.set(placeId, request);
  return request;
}
