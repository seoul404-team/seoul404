// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import sharp from "sharp";
import { serve } from "../netlify/functions/place-media.mjs";
import { publish, versions } from "../netlify/media/publish.mjs";
import { publishAlbums } from "../netlify/media/albums.mjs";
import { groupOf } from "../netlify/media/store.mjs";
import places from "../src/features/places/data/places.snapshot.json" with { type: "json" };

const origin = "https://example.supabase.co";
const tag = "0123456789abcdef0123456789abcdef-1";
const route = (id, v = tag) => `photos/${id}/${v}`;
let store;
const get = (path) => serve(new Request("https://app.example/media/" + path), store);
const entry = (id) => ({ name: id + ".webp", metadata: { eTag: `"${tag}"`, mimetype: "image/webp" } });
const open = (rows = [{ id: "tower" }], range = rows.length ? "0-0/1" : "*/0") =>
  Response.json(rows, { headers: { "content-range": range } });
const source = (bytes, etag = tag) =>
  new Response(bytes, { headers: { ETag: `"${etag}"`, "content-type": "image/webp" } });

beforeEach(() => {
  const blobs = new Map();
  store = {
    getWithMetadata: async key => blobs.get(key),
    get: async key => blobs.get(key)?.data,
    set: vi.fn(async (key, data, options) => {
      if (blobs.has(key) ? blobs.get(key).etag !== options.onlyIfMatch : !options.onlyIfNew)
        return { modified: false };
      blobs.set(key, { data, metadata: options.metadata, etag: String(Math.random()) });
      return { modified: true };
    }),
    setJSON: (...args) => store.set(...args),
  };
  vi.stubEnv("VITE_SUPABASE_URL", origin);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("returns only versions and tombstones, including hidden versions", async () => {
  fetch.mockResolvedValueOnce(open([{ id: "tower" }, { id: "hanok" }], "0-1/2"))
    .mockResolvedValueOnce(Response.json(["tower", "ilmi", "cable", "unknown"].map(entry)));
  const manifest = await versions();
  expect(Object.keys(manifest)).toEqual(places.map(({ id }) => id));
  expect(manifest).toMatchObject({ tower: tag, ilmi: tag, cable: null, hanok: null });
  expect(fetch.mock.calls[0][0]).toContain("unlock_game_code=is.null");
  for (const [url, opts] of fetch.mock.calls) {
    expect(new URL(url).origin).toBe(origin);
    expect(opts.headers.apikey).toBe("sb_publishable_test");
    expect(opts.headers.authorization).toBeUndefined();
    expect(opts.redirect).toBe("error");
  }
});

it.each([
  [open(), new Response(null, { status: 503 })],
  [open(), Response.json([])],
  [open(), Response.json([entry("tower"), { name: "cable.webp", metadata: {} }])],
  [open(), Response.json([entry("tower"), entry("tower")])],
  [open(), Response.json([entry("tower")], { status: 206 })],
  [open([{ id: "tower" }], "0-0/2"), Response.json([entry("tower")])],
])("never caches incomplete listings as mass deletions (%#)", async (db, listing) => {
  fetch.mockResolvedValueOnce(db).mockResolvedValueOnce(listing);
  await expect(publish(store)).rejects.toThrow();
  expect(store.set).not.toHaveBeenCalled();
});

it("동기화 후 방문 시 원본 조회·변환 없이 필요한 크기로 제공한다", async () => {
  const bytes = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "red" } }).webp().toBuffer();
  const listing = () => fetch.mockResolvedValueOnce(open())
    .mockResolvedValueOnce(Response.json([entry("tower"), entry("ilmi")]));
  listing().mockResolvedValueOnce(source(bytes));
  const key = groupOf.get("tower");
  expect(await publish(store)).toContain("gallery-" + key);
  const writes = store.set.mock.calls.length;
  listing();
  expect(await publish(store)).toEqual([]);
  expect(store.set).toHaveBeenCalledTimes(writes);
  fetch.mockClear();
  const response = await get("versions");
  expect(response.headers.get("netlify-cdn-cache-control")).toContain("durable, s-maxage=60");
  const { tags, packs } = await response.json();
  expect(tags.tower).toBe(tag);
  const pack = packs[key];
  expect(Object.keys(pack.sizes)).toEqual(["tower"]);
  const preview = await get("sheet/tower");
  expect(preview.headers.get("X-Photo-Tag")).toBe(tag);
  const body = await preview.arrayBuffer();
  expect((await sharp(body).metadata()).width).toBe(640);
  expect(await (await get(pack.url.slice(7))).arrayBuffer()).toEqual(body);
  for (const path of ["hero/tower", route("tower")]) {
    const photo = await get(path);
    expect(photo.headers.get("Netlify-Cache-Tag")).toBe("gallery-" + key);
    expect((await sharp(await photo.arrayBuffer()).metadata()).width).toBe(960);
  }
  for (const path of ["hero/ilmi", route("ilmi"), route("unknown"), route("tower", "bad"),
    route("tower", "b".repeat(32)), "hero/cable", "pack/catalog/" + tag]) {
    const res = await get(path);
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toBe("no-store");
  }
  expect(fetch).not.toHaveBeenCalled();
  const next = "e".repeat(32);
  const change = () => fetch.mockResolvedValueOnce(open()).mockResolvedValueOnce(Response.json([
    { name: "tower.webp", metadata: { eTag: next, mimetype: "image/webp" } },
  ]));
  change().mockResolvedValueOnce(source(bytes));
  await expect(publish(store)).rejects.toThrow();
  expect((await get("hero/tower")).headers.get("X-Photo-Tag")).toBe(tag);
  change().mockResolvedValueOnce(source(bytes, next));
  expect(await publish(store)).toEqual(["gallery-catalog", "gallery-" + key]);
  expect(store.set.mock.calls.length).toBe(writes + 2);
  expect((await get("hero/tower")).headers.get("X-Photo-Tag")).toBe(next);
  expect((await get(pack.url.slice(7))).status).toBe(404);
  fetch.mockResolvedValueOnce(open([{ id: "hanok" }])).mockResolvedValueOnce(Response.json([entry("tower")]));
  await publish(store);
  expect((await get("hero/tower")).status).toBe(404);
});

it("긴 변이 960px 이하인 기존 WebP도 CDN 전송용으로 인코딩한다", async () => {
  const image = sharp({ create: { width: 600, height: 400, channels: 3, background: "#b26635" } });
  const original = await image.webp({ lossless: true }).toBuffer();
  fetch.mockResolvedValueOnce(open())
    .mockResolvedValueOnce(Response.json([entry("tower")]))
    .mockResolvedValueOnce(source(original));
  await publish(store);
  const hero = Buffer.from(await (await get("hero/tower")).arrayBuffer());
  expect((await sharp(hero).metadata()).width).toBe(600);
  expect(hero.equals(original)).toBe(false);
});

it("publishes the registered public gallery in order and sends its first two photos together", async () => {
  const names = ["tower/first.webp", "tower/second.webp", "tower/third.webp", "cliff/secret.webp"];
  const photos = await Promise.all(names.map((_, index) => sharp({
    create: { width: 100 + index, height: 80, channels: 3, background: "blue" },
  }).webp().toBuffer()));
  const downloaded = [];
  let towerOpen = true;
  fetch.mockImplementation(async (input) => {
    const { pathname } = new URL(input);
    if (pathname === "/rest/v1/places") return open([{ id: towerOpen ? "tower" : "hanok" }]);
    if (pathname === "/rest/v1/place_images") {
      return Response.json(names.map(object_path => ({ place_id: object_path.split("/")[0], object_path })));
    }
    if (pathname.includes("/list-v2/")) {
      return Response.json({ hasNext: false, objects: [...names].reverse().map(name =>
        ({ name, metadata: { eTag: tag, mimetype: "image/webp" } })) });
    }
    const name = pathname.split("/place-images/")[1];
    downloaded.push(name);
    return source(photos[names.indexOf(name)]);
  });
  expect(await publishAlbums(store)).toEqual(["gallery-album-tower"]);
  expect(downloaded).toEqual(names.slice(0, 3));
  expect(await publishAlbums(store)).toEqual([]);
  expect(downloaded).toHaveLength(3);
  fetch.mockClear();

  const initial = await get("gallery/tower");
  const bytes = Buffer.from(await initial.arrayBuffer());
  const index = Number(initial.headers.get("X-Gallery-Index-Length"));
  expect(JSON.parse(bytes.subarray(0, index).toString()).map(([path]) => path)).toEqual(names.slice(0, 3));
  expect(bytes.subarray(index)).toEqual(Buffer.concat(photos.slice(0, 2)));
  expect(initial.headers.get("Netlify-Cache-Tag")).toBe("gallery-album-tower");
  const later = await get("gallery/tower/" + tag + "/third.webp");
  expect(Buffer.from(await later.arrayBuffer())).toEqual(photos[2]);
  expect(later.headers.get("Cache-Control")).toContain("immutable");
  expect((await get("gallery/cliff")).status).toBe(404);
  expect((await get("gallery/cliff/" + tag + "/secret.webp")).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();

  towerOpen = false;
  expect(await publishAlbums(store)).toEqual(["gallery-album-tower"]);
  expect((await get("gallery/tower")).status).toBe(404);
  expect((await get("gallery/tower/" + tag + "/third.webp")).status).toBe(404);
});
