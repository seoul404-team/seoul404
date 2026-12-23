import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { buildPhotoPacks } from "../scripts/photoPacks.ts";

afterEach(() => vi.unstubAllGlobals());

it("게스트 공개 목록과 스냅샷의 교집합만 크기 제한이 있는 WebP 묶음으로 배포한다", async () => {
  const origin = "https://example.test";
  const catalogue = origin + "/rest/v1/places?select=id&unlock_game_code=is.null";
  const photo = (id) => origin + "/storage/v1/object/place-images/" + id + ".webp";
  const large = await sharp({ create: { width: 900, height: 800, channels: 3,
    noise: { type: "gaussian", mean: 128, sigma: 64 } } }).webp().toBuffer();
  const small = (background) => sharp({ create: { width: 64, height: 90, channels: 3, background } }).webp().toBuffer();
  const sources = { tower: large, cable: await small("red"), hanok: large, "gangnam-03": await small("green") };
  const ids = Object.keys(sources);
  const fetch = vi.fn(async (url) => {
    if (url === catalogue) return Response.json([...ids, "ilmi", "unknown", "../invalid"].map((id) => ({ id })));
    const id = ids.find((id) => photo(id) === url);
    return new Response(sources[id], { headers: { "content-type": "image/webp", etag: '"' + "a".repeat(32) + '-1"' } });
  });
  vi.stubGlobal("fetch", fetch);
  const files = new Map();
  const build = () => buildPhotoPacks(origin, "guest", (file, data) => files.set("/" + file, data));
  const packs = await build();
  expect(fetch.mock.calls.map(([url]) => url).sort()).toEqual([catalogue, ...ids.map(photo)].sort());
  for (const [, options] of fetch.mock.calls) {
    expect(options).toMatchObject({ headers: { apikey: "guest" }, redirect: "error" });
  }
  expect(packs.flatMap((p) => Object.keys(p.sizes)).sort()).toEqual([...ids].sort());
  expect(packs.filter((p) => p.area === "namsan")).toHaveLength(2);
  for (const { url, sizes, tags } of packs) {
    const bytes = files.get(url);
    expect(bytes.length).toBeLessThanOrEqual(320 * 1024);
    let offset = 0;
    for (const [id, size] of Object.entries(sizes)) {
      const image = bytes.subarray(offset, offset + size);
      expect(tags[id]).toBe("a".repeat(32) + "-1");
      expect(Buffer.compare(files.get("/assets/photos/" + id + "-" + tags[id] + ".webp"), image)).toBe(0);
      expect(new DataView(image.buffer, image.byteOffset).getUint32(4, true) + 8).toBe(size);
      const { format, width, height } = await sharp(image).metadata();
      expect([format, width, height]).toEqual(sources[id] === large ? ["webp", 720, 640] : ["webp", 64, 90]);
      offset += size;
    }
    expect(offset).toBe(bytes.length);
  }
  sources["gangnam-03"] = await small("blue");
  const next = await build();
  const cover = (list) => list.find((p) => p.area === "covers").url;
  expect(cover(next)).not.toBe(cover(packs));
  expect(next.filter((p) => p.area === "namsan")).toEqual(packs.filter((p) => p.area === "namsan"));
});
