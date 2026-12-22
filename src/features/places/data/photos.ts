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
  const entry = cache.get(id);
  if (entry) bytes -= entry.blob.size;
  cache.delete(id);
}

async function download(placeId: string) {
  try {
    // DB의 CHECK(object_path = place_id || '.webp')와 Storage RLS가 등록 여부를 확인한다.
    // 첫 접속의 공개 사진은 HTML 파싱 중 시작한 동일 요청을 이용한다.
    const early = typeof window !== "undefined" ? window.firstPlacePhoto : undefined;
    let data: Blob | undefined;
    if (early?.id === placeId) {
      delete window.firstPlacePhoto;
      data = await early.result;
    }
    if (!data) {
      const { client } = getSupabase();
      const result = await client.storage.from(placeImageBucket).download(placeId + ".webp");
      if (result.error || !result.data) return undefined;
      data = result.data;
    }
    if (!data.size || data.type !== "image/webp") return undefined;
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
