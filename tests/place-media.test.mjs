// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import sharp from "sharp";
import handler from "../netlify/functions/place-media.mjs";
import places from "../src/features/places/data/places.snapshot.json" with { type: "json" };

const origin = "https://example.supabase.co";
const tag = "0123456789abcdef0123456789abcdef-1";
const route = (id, v = tag) => `photos/${id}/${v}`;
const get = (path) => handler(new Request("https://app.example/media/" + path, {
  headers: { authorization: "Bearer ignored" },
}));
const entry = (id) => ({ name: id + ".webp", metadata: { eTag: `"${tag}"`, mimetype: "image/webp" } });
const open = (rows = [{ id: "tower" }], range = rows.length ? "0-0/1" : "*/0") =>
  Response.json(rows, { headers: { "content-range": range } });
const source = (bytes, etag = tag) =>
  new Response(bytes, { headers: { ETag: `"${etag}"`, "content-type": "image/webp" } });

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", origin);
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("returns only versions and tombstones, including hidden versions, with a short CDN lifetime", async () => {
  fetch.mockResolvedValueOnce(open([{ id: "tower" }, { id: "hanok" }], "0-1/2"))
    .mockResolvedValueOnce(Response.json(["tower", "ilmi", "cable", "unknown"].map(entry)));
  const response = await get("versions");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("must-revalidate");
  expect(response.headers.get("netlify-cdn-cache-control")).toContain("durable, s-maxage=15");
  const manifest = await response.json();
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
  const response = await get("versions");
  expect(response.status).toBe(502);
  expect(response.headers.get("cache-control")).toBe("no-store");
});

it("blocks unknown and hidden binaries, malformed tags, and newly locked public places", async () => {
  for (const path of [route("ilmi"), route("unknown"), route("tower", "bad")])
    expect((await get(path)).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
  fetch.mockResolvedValueOnce(open([]));
  expect((await get(route("tower"))).status).toBe(404);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("does not cache a changed object at the wrong version", async () => {
  fetch.mockResolvedValueOnce(open()).mockResolvedValueOnce(source("", "e".repeat(32)));
  const response = await get(route("tower"));
  expect(response.status).toBe(404);
  expect(response.headers.get("cache-control")).toBe("no-store");
});

it.each([[1080, 540, 720, 360], [20, 40, 20, 40]])(
  "serves versioned WebP at up to 720 px for %i × %i", async (width, height, w, h) => {
    const bytes = await sharp({ create: { width, height, channels: 3, background: "white" } }).webp().toBuffer();
    fetch.mockResolvedValueOnce(open()).mockResolvedValueOnce(source(bytes));
    const response = await get(route("tower"));
    expect(fetch.mock.calls[1][0]).toBe(origin + "/storage/v1/object/place-images/tower.webp?v=" + tag);
    expect(response.status).toBe(200);
    expect(response.headers.get("etag")).toBe(`"${tag}"`);
    expect(response.headers.get("cache-control")).toContain("max-age=86400");
    expect(response.headers.get("netlify-cdn-cache-control")).toContain("durable, s-maxage=86400");
    expect(await sharp(await response.arrayBuffer()).metadata()).toMatchObject({ width: w, height: h, format: "webp" });
  },
);
