import { getSupabase } from "../../../shared/api/supabase";

const placeImageBucket = "place-images";
type ImageRow = { place_id: string; object_path: string };

export async function fetchPlaceImageRows(): Promise<ImageRow[]> {
  const { client } = getSupabase();
  const rows: ImageRow[] = [];
  // 컬럼 권한으로 허용된 이미지 식별자만 조회한다.
  for (let offset = 0; ; offset += 200) {
    const { data, error } = await client
      .from("place_images")
      .select("place_id,object_path")
      .order("place_id")
      .range(offset, offset + 199);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 200) break;
  }
  if (rows.some((row) => !/^[a-z0-9-]+$/.test(row.place_id) || !/^[a-z0-9-]+\.webp$/.test(row.object_path))) {
    throw new Error("Invalid place image mapping");
  }
  return rows;
}

// 발견 진입 시 경로만 준비하고, 동시에 여러 화면이 요청해도 한 번만 조회한다.
const ttl = 30 * 60_000;
let paths: Map<string, string> | undefined;
let pathsExpireAt = 0;
let loading: Promise<Map<string, string> | undefined> | undefined;

export async function loadPhotoPaths() {
  if (paths && Date.now() < pathsExpireAt) return paths;
  loading ??= fetchPlaceImageRows()
    .then((rows) => {
      paths = new Map(rows.map(({ place_id, object_path }) => [place_id, object_path]));
      pathsExpireAt = Date.now() + ttl;
      return paths;
    })
    .catch(() => undefined)
    .finally(() => { loading = undefined; });
  return loading;
}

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
    const path = (await loadPhotoPaths())?.get(placeId);
    if (!path) return undefined;
    const expires = pathsExpireAt;
    const { client } = getSupabase();
    const { data, error } = await client.storage.from(placeImageBucket).download(path);
    if (error || !data?.size || data.type !== "image/webp") return undefined;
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
  if (!/^[a-z0-9-]+$/.test(placeId)) return undefined;
  const cached = cachedPhoto(placeId);
  if (cached) return cached;
  const existing = pending.get(placeId);
  if (existing) return existing;
  const request = download(placeId).finally(() => pending.delete(placeId));
  pending.set(placeId, request);
  return request;
}
