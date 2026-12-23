import type { PhotoPack } from "../src/features/places/data/firstPhoto.ts";
import { districtPhotos } from "../src/features/places/data/firstPhoto.ts";
import places from "../src/features/places/data/places.snapshot.json" with { type: "json" };

// Netlify 빌드에서만 실행한다. 게스트 권한으로 조회하고 원본은 디스크에 쓰지 않는다.
export async function buildPhotoPacks(origin: string, apikey: string, emit: (file: string, data: Uint8Array) => void) {
  const { default: sharp } = await import("sharp");
  async function read(path: string) {
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(origin + path, {
          headers: { apikey }, redirect: "error", signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) throw new Error("Photo source returned " + response.status);
        return response;
      } catch (error) {
        if (attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }

  const catalogue = await read("/rest/v1/places?select=id&unlock_game_code=is.null");
  const open = new Set((await catalogue.json() as { id: string }[]).map((p) => p.id));
  const rows = places.filter((p) => !p.unlock_game_code && open.has(p.id));
  if (!rows.length) throw new Error("No public places available");
  const images = new Map<string, Uint8Array>();
  const tags = new Map<string, string>();
  const queue = rows.values();
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (const { id } of queue) {
      if (!/^[a-z0-9-]+$/.test(id)) throw new Error("Invalid place ID");
      const response = await read("/storage/v1/object/place-images/" + id + ".webp");
      if (!response.headers.get("content-type")?.startsWith("image/webp")) throw new Error("Expected WebP: " + id);
      const tag = response.headers.get("etag")?.replace(/^"([^"]+)"$/, "$1");
      if (!tag || !/^[a-f0-9]{32}(?:-[0-9]+)?$/.test(tag)) throw new Error("Missing photo version: " + id);
      tags.set(id, tag);
      const source = new Uint8Array(await response.arrayBuffer());
      const resized = await sharp(source).autoOrient()
        .resize(720, 720, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 76, effort: 5 }).toBuffer();
      images.set(id, resized);
      emit("assets/photos/" + id + "-" + tag + ".webp", resized);
    }
  }));

  const packs: PhotoPack[] = [];
  const covers = Object.values(districtPhotos);
  const buckets = new Map<string, typeof rows>();
  for (const row of rows) {
    const key = covers.includes(row.id) ? "covers" : row.area_id;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(row);
  }
  let total = 0;
  for (const [area, group] of buckets) {
    let sizes: Record<string, number> = {};
    let bytes = 0;
    async function flush() {
      const data = new Uint8Array(bytes);
      let offset = 0;
      for (const [id, size] of Object.entries(sizes)) {
        data.set(images.get(id)!, offset);
        offset += size;
      }
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
      const version = Array.from(hash.subarray(0, 10), (n) => n.toString(16).padStart(2, "0")).join("");
      const path = "assets/photos/" + area + "-" + version + ".bin";
      emit(path, data);
      packs.push({ area, url: "/" + path, sizes,
        tags: Object.fromEntries(Object.keys(sizes).map((id) => [id, tags.get(id)!])),
      });
      total += bytes;
      sizes = {};
      bytes = 0;
    }
    for (const { id } of group) {
      const size = images.get(id)!.length;
      if (bytes && bytes + size > 320 * 1024) await flush();
      sizes[id] = size;
      bytes += size;
    }
    if (bytes) await flush();
  }
  console.log("Guest photos", images.size, "packs", packs.length, "bytes", total);
  return packs;
}
