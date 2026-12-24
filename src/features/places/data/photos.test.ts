import { afterEach, expect, it, vi } from "vitest";
import { galleryPhoto, getPlacePhoto, setGalleryPhotoSource } from "./photos";
import { startGallery, type PhotoPack } from "./firstPhoto";

const { download, from } = vi.hoisted(() => {
  const download = vi.fn();
  const list = vi.fn();
  return { download, list, from: vi.fn(() => ({ download, list })) };
});
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: { storage: { from } } }),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("경로 목록을 별도로 기다리지 않고 등록된 파일을 한 번만 요청한다", async () => {
  vi.useFakeTimers();
  const data = new Blob(["webp"], { type: "image/webp" });
  download.mockResolvedValue({ data, error: null });
  const load = () => getPlacePhoto("market");
  const pair = [load(), load()];
  expect(await Promise.all(pair)).toEqual([data, data]);
  expect(download).toHaveBeenCalledExactlyOnceWith("market.webp");
  expect(await load()).toBe(data);
  expect(from).toHaveBeenCalledExactlyOnceWith("place-images");
  vi.advanceTimersByTime(30 * 60_000);
  expect(await load()).toBe(data);
  expect(download).toHaveBeenCalledTimes(2);
});

it("잘못된 경로는 요청하지 않고 일시적인 실패는 캐시하지 않는다", async () => {
  expect(await getPlacePhoto("../hotteok")).toBeUndefined();
  expect(await getPlacePhoto("missing")).toBeUndefined();
  expect(download).not.toHaveBeenCalled();
  const data = new Blob(["photo"], { type: "image/webp" });
  download.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ data, error: null });
  expect(await getPlacePhoto("hotteok")).toBeUndefined();
  expect(await getPlacePhoto("hotteok")).toBe(data);
  expect(download).toHaveBeenCalledTimes(2);
});

it("추가 WebP를 직접 받고 시트를 확장해도 같은 다운로드와 전송본을 재사용한다", async () => {
  const path = "tower/east.webp";
  const data = new Blob(["gallery"], { type: "image/webp" });
  download.mockResolvedValue({ data, error: null });
  const request = galleryPhoto(path);
  expect(galleryPhoto(path)).toBe(request);
  expect(await request).toBe(data);
  expect(await galleryPhoto(path)).toBe(data);
  expect(download).toHaveBeenCalledExactlyOnceWith(path, {}, { signal: expect.any(AbortSignal) });
  expect(from).toHaveBeenCalledExactlyOnceWith("place-images");
});

it("갤러리 CDN 장애 시 같은 경로의 축소본을 Storage에서 한 번 받는다", async () => {
  const path = "tower/lane.webp";
  const url = "/media/gallery/tower/" + "a".repeat(32) + "/lane.webp";
  const fetchPhoto = vi.fn(async () => new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", fetchPhoto);
  const webp = new Blob(["webp"], { type: "image/webp" });
  download.mockResolvedValue({ data: webp, error: null });
  setGalleryPhotoSource(path, url);
  expect(await galleryPhoto(path)).toBe(webp);
  expect(await galleryPhoto(path)).toBe(webp);
  expect(fetchPhoto).toHaveBeenCalledExactlyOnceWith(url, { signal: expect.any(AbortSignal) });
  expect(download).toHaveBeenCalledExactlyOnceWith(path, {}, { signal: expect.any(AbortSignal) });
});

const packs: PhotoPack[] = [
  { area: "covers", url: "/covers", sizes: { "gangnam-03": 2, "seongsu-07": 2 } },
  ...Array.from({ length: 9 }, (_, i) => ({
    area: i > 4 ? "gangnam" : "namsan", url: "/pack-" + i, sizes: { ["place-" + i]: 4 },
  })),
];
function visit(pathname: string, saveData = false) {
  let start!: () => Promise<void>;
  const headers: { href: string; fetchPriority: string }[] = [];
  vi.stubGlobal("window", {});
  vi.stubGlobal("location", { pathname });
  vi.stubGlobal("navigator", { connection: { saveData } });
  vi.stubGlobal("document", {
    addEventListener: (event: string, fn: () => Promise<void>) => {
      expect(event).toBe("DOMContentLoaded");
      start = fn;
    },
    head: { append: (item: typeof headers[number]) => headers.push(item) },
    createElement: () => ({}),
  });
  const areas = Object.fromEntries(packs.flatMap(p => Object.keys(p.sizes).map(key => [key, p.area])));
  areas["gangnam-03"] = "gangnam";
  startGallery(areas);
  return { start, headers, gallery: window.placeGallery! };
}

const tag = "a".repeat(32);
const backgroundArt = ["/v8/travel/map.webp", "/v8/onboarding/gangnam.webp"];
const reply = () => new Response("hero", { headers: { "Content-Type": "image/webp", "X-Photo-Tag": tag } });

it.each([403, 404])("공개 경로에서 명시적으로 거절한 사진(%s)은 원본을 요청하지 않는다", async status => {
  vi.resetModules();
  const { getPlacePhoto } = await import("./photos");
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status })));
  visit("/", true);
  expect(await getPlacePhoto("gangnam-03")).toBeUndefined();
  expect(download).not.toHaveBeenCalled();
});

it.each(["목록 장애", "버전 등록", "버전 교체"])("%s 중 CDN 장애가 나면 등록된 원본으로 복구하고 삭제는 존중한다", async mode => {
  vi.resetModules();
  const { applyPhotoVersions, getPlacePhoto } = await import("./photos");
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
  const { gallery } = visit("/", true);
  const id = "gangnam-03";
  if (mode !== "목록 장애") gallery.tags.set(id, tag);
  if (mode === "버전 교체") applyPhotoVersions({ [id]: "b".repeat(32) });
  const original = new Blob(["original"], { type: "image/webp" });
  download.mockResolvedValue({ data: original, error: null });
  expect(await getPlacePhoto(id)).toBe(original);
  expect(await getPlacePhoto(id)).toBe(original);
  expect(download).toHaveBeenCalledTimes(1);
  applyPhotoVersions({ [id]: null });
  expect(await getPlacePhoto(id)).toBeUndefined();
  expect(download).toHaveBeenCalledTimes(1);
});

it("CDN 응답 대기 중 버전이 도착해도 현재 사진 요청이 빈 값으로 끝나지 않는다", async () => {
  vi.resetModules();
  const { getPlacePhoto } = await import("./photos");
  let fail!: (response: Response) => void;
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url === "/media/versions") return Response.json({});
    return new Promise<Response>(resolve => { fail = resolve; });
  }));
  const { gallery } = visit("/", true);
  const id = "gangnam-03";
  const photo = getPlacePhoto(id);
  gallery.tags.set(id, tag);
  const secondCdnRequest = vi.fn(async () => new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", secondCdnRequest);
  const original = new Blob(["fresh"], { type: "image/webp" });
  download.mockResolvedValue({ data: original, error: null });
  fail(new Response(null, { status: 503 }));
  expect(await photo).toBe(original);
  expect(download).toHaveBeenCalledExactlyOnceWith(id + ".webp", { cacheNonce: tag });
  expect(secondCdnRequest).not.toHaveBeenCalled();
});
function data(url: string) {
  if (url === "/media/versions") return Response.json({
    tags: Object.fromEntries(packs.flatMap(p => Object.keys(p.sizes).map(key => [key, tag]))),
    packs: Object.fromEntries(packs.map(p => [p.url, p])),
  });
  return url.startsWith("/media/") ? reply() : new Response("abcd");
}

it("첫 표지만 요청하며 동일 사진의 빠른 재선택은 다운로드를 공유한다", async () => {
  const fetch = vi.fn(async (url: string) => data(url));
  vi.stubGlobal("fetch", fetch);
  const { start, gallery } = visit("/places/gangnam-03/detail", true);
  await gallery.initial;
  expect(start).toBeUndefined();
  expect(await (await getPlacePhoto("gangnam-03"))?.text()).toBe("hero");
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/media/hero/gangnam-03", "/media/versions"]);
  const next = gallery.request("place-8");
  expect(gallery.request("place-8")).toBe(next);
  await next;
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(gallery.request("ilmi")).toBeUndefined();
});

it("절약 모드에서 시트 사진만 받고 목록 장애 중에도 표시한다", async () => {
  const fetch = vi.fn(async (url: string) => url === "/media/versions" ? new Response(null, { status: 503 }) : reply());
  vi.stubGlobal("fetch", fetch);
  const { start } = visit("/places/gangnam-03", true);
  expect(start).toBeUndefined();
  expect(await (await getPlacePhoto("gangnam-03"))?.text()).toBe("hero");
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/media/sheet/gangnam-03", "/media/versions"]);
  expect(download).not.toHaveBeenCalled();
});

it.each(["/discover", "/", "/onboarding", "/discover/districts/gangnam"])("%s에서 사진을 선택하기 전에 묶음을 내려받지 않는다", async path => {
  const fetch = vi.fn(async (url: string) => data(url));
  vi.stubGlobal("fetch", fetch);
  const { gallery, start, headers } = visit(path);
  await gallery.initial;
  gallery.warmSplash();
  gallery.finishSplash();
  await start?.();
  expect(headers.map(item => item.href)).toEqual(backgroundArt);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/media/versions"]);
});

it("첫 CDN 응답이 멈추면 3초에 한 번만 원본으로 전환한다", async () => {
  vi.useFakeTimers();
  vi.resetModules();
  const { getPlacePhoto } = await import("./photos");
  vi.stubGlobal("fetch", vi.fn(async (path: string, init: RequestInit) => {
    if (path === "/media/versions") return Response.json({});
    return new Promise<Response>((_, reject) => {
      init.signal!.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
    });
  }));
  visit("/", true);
  const original = new Blob(["photo"], { type: "image/webp" });
  download.mockResolvedValue({ data: original, error: null });
  const result = getPlacePhoto("gangnam-03");
  await vi.advanceTimersByTimeAsync(2999);
  expect(download).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(await result).toBe(original);
  expect(download).toHaveBeenCalledTimes(1);
});

it("HTML 부트스트랩에서 CDN이 일시 실패하면 상세는 실패를 공유하고 전송본을 한 번 요청한다", async () => {
  vi.resetModules();
  const { getPlacePhoto } = await import("./photos");
  const fetch = vi.fn(async (url: string) => new Response(null, { status: url === "/media/versions" ? 200 : 503 }));
  vi.stubGlobal("fetch", fetch);
  const { gallery } = visit("/places/gangnam-03/detail", true);
  expect(await gallery.request("gangnam-03")).toBeUndefined();
  const resized = new Blob(["resized"], { type: "image/webp" });
  download.mockResolvedValue({ data: resized, error: null });
  expect(await getPlacePhoto("gangnam-03")).toBe(resized);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/media/hero/gangnam-03", "/media/versions"]);
  expect(download).toHaveBeenCalledExactlyOnceWith("gangnam-03.webp");
});
