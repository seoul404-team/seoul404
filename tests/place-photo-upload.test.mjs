import { expect, it, vi } from "vitest";
import sharp from "sharp";
import { photoHash, photoUpload, preparePhoto } from "../scripts/place-photo-upload.mjs";

function source(width, height) {
  return sharp({ create: { width, height, channels: 3, background: "#764325" } }).jpeg().toBuffer();
}

it("보관 바이트는 그대로 유지하고 표지와 갤러리를 각 한도 안의 WebP로 만든다", async () => {
  const original = await source(1400, 2200);
  const [hero, gallery] = await Promise.all([
    preparePhoto(original, "tower.webp", 0), preparePhoto(original, "tower/inside.webp", 1),
  ]);
  expect(hero.original).toEqual(original);
  expect(hero.fields.original_path).toBe("tower.webp/" + photoHash(original) + ".jpg");
  expect(hero.fields).toMatchObject({ width_px: 611, height_px: 960 });
  expect(gallery.fields).toMatchObject({ width_px: 407, height_px: 640 });
  expect(gallery.fields.sha256).toBe(photoHash(gallery.web));
  expect((await sharp(gallery.web).metadata()).format).toBe("webp");
  const small = await preparePhoto(await source(110, 240), "tower/small.webp", 2);
  expect(small.fields).toMatchObject({ width_px: 110, height_px: 240 });
  const landscape = await preparePhoto(await source(2400, 1600), "tower.webp", 0);
  expect(landscape.fields).toMatchObject({ width_px: 960, height_px: 640 });
});

function fakeClient(row, input) {
  const files = { "place-images": new Map([[row.object_path, input]]), "place-image-originals": new Map() };
  const stored = { ...row };
  const events = [];
  const client = {
    storage: { from: name => ({
      async download(path) {
        const bytes = files[name].get(path);
        return bytes ? { data: new Blob([bytes]) } : { error: "missing" };
      },
      async upload(path, bytes) {
        events.push(name);
        files[name].set(path, bytes);
        return {};
      },
    }) },
    from: () => ({
      select: () => ({
        eq() { return this; },
        maybeSingle() { return this; },
        async throwOnError() { return { data: stored.original_path ? { ...stored } : null }; },
      }),
      insert: record => ({
        async throwOnError() { Object.assign(stored, record); },
      }),
      update: patch => ({
        eq() { return this; },
        is() { return this; },
        select() { return this; },
        single() { return this; },
        async throwOnError() { Object.assign(stored, patch); },
      }),
    }),
  };
  return { client, files, stored, events };
}

it("기존 경로의 교체 전 원본을 저장하고, 재실행에서도 같은 원본으로 같은 파일을 만든다", async () => {
  const jpeg = await source(1600, 1200);
  const input = await sharp(jpeg).webp().toBuffer();
  const row = { place_id: "ilmi", sort_order: 0, object_path: "ilmi.webp", sha256: photoHash(input) };
  const { client, files, stored, events } = fakeClient(row, input);
  const ops = photoUpload(client);
  const dry = await ops.backfill(row, false);
  expect(events).toEqual([]);
  expect(await ops.backfill(row, true)).toEqual(dry);
  expect(events).toEqual(["place-image-originals", "place-images"]);
  expect(files["place-image-originals"].get(stored.original_path)).toEqual(input);
  const resized = files["place-images"].get(row.object_path);
  expect((await sharp(resized).metadata()).width).toBe(960);
  expect(await ops.backfill(stored, true)).toEqual(dry);
  expect(files["place-images"].get(row.object_path)).toEqual(resized);
  expect(files["place-image-originals"].size).toBe(1);
});

it("원본 쓰기에 실패하면 기존 전송 경로를 교체하지 않는다", async () => {
  const input = await source(1500, 1300);
  const row = { place_id: "ilmi", sort_order: 0, object_path: "ilmi.webp", sha256: photoHash(input) };
  const { client, files, stored, events } = fakeClient(row, input);
  const from = client.storage.from;
  client.storage.from = name => name === "place-image-originals" ?
    { ...from(name), upload: vi.fn().mockResolvedValue({ error: "offline" }) } : from(name);
  await expect(photoUpload(client).backfill(row, true)).rejects.toThrow("저장된 사진을 확인할 수 없습니다.");
  expect(events).toEqual([]);
  expect(stored.original_path).toBeUndefined();
  expect(files["place-images"].get(row.object_path)).toEqual(input);
});

it("업로드한 추가 사진은 원본 바이트를 보관하고 기존 사진 주소 체계로 640px WebP를 등록한다", async () => {
  const input = await source(1800, 1200);
  const row = { place_id: "tower", sort_order: 1, object_path: "tower/view.webp", source_url: "https://example.com/museum" };
  const { client, files, stored, events } = fakeClient({ ...row }, input);
  files["place-images"].clear();
  const ops = photoUpload(client);
  await ops.upload(row, input, true);
  expect(events).toEqual(["place-image-originals", "place-images"]);
  expect(files["place-image-originals"].get(stored.original_path)).toEqual(input);
  expect(stored).toMatchObject({ width_px: 640, height_px: 427, sort_order: 1 });
  expect((await sharp(files["place-images"].get(row.object_path)).metadata()).format).toBe("webp");
  await expect(ops.upload(row, await source(1200, 1800), true)).rejects.toThrow("이미 사용 중인 순서");
  expect(events).toHaveLength(2);
});
