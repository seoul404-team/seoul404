import { afterEach, expect, it, vi } from "vitest";
import { galleryPhoto, getPlacePhoto, setGalleryPhotoSource } from "./photos";
import { startGallery, type PhotoPack } from "./firstPhoto";

const { download, from } = vi.hoisted(() => {
  const download = vi.fn();
  const list = vi.fn();
  return { download, list, from: vi.fn(() => ({ download, list })) };
});
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: { storage: { from }, from: () => ({
    select() { return this; }, order() { return this; }, abortSignal() { return this; },
    throwOnError: async () => ({ count: 4, data: [
      { place_id: "gangnam-03", object_path: "gangnam-03.webp" },
      { place_id: "market", object_path: "market/first.webp" },
      { place_id: "hotteok", object_path: "hotteok/first.webp" },
      { place_id: "market", object_path: "market/second.webp" },
    ] }),
  }) } }),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("기존 대표가 비공개인 경우 첫 공개 사진을 한 번만 요청한다", async () => {
  vi.useFakeTimers();
  const data = new Blob(["webp"], { type: "image/webp" });
  download.mockResolvedValue({ data, error: null });
  const load = () => getPlacePhoto("market");
  const pair = [load(), load()];
  expect(await Promise.all(pair)).toEqual([data, data]);
  expect(download).toHaveBeenCalledExactlyOnceWith("market/first.webp");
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

it("정적 숨은 명소는 필요한 별을 얻은 뒤에만 대표 사진과 갤러리 두 장을 선요청한다", async () => {
  const fetch = vi.fn(async (url: string) => new Response(url, { headers: { "Content-Type": "image/webp" } }));
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("window", {});
  vi.stubGlobal("location", { pathname: "/places/ilmi/detail" });
  vi.stubGlobal("navigator", {});
  const files = ["a", "b", "c", "d"].map(char => char.repeat(24) + ".webp");
  const initialize = (stars: number) => {
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ onboarded: true, best: { "1-1": stars } }) });
    startGallery({}, { ilmi: { hero: files[0], sheet: files[0], gallery: files.slice(1), unlock: ["1-1", 3] } }, "test");
  };
  initialize(2);
  expect(fetch).not.toHaveBeenCalled();
  initialize(3);
  await Promise.all([getPlacePhoto("ilmi"), galleryPhoto("/media/static/" + files[1])]);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(files.slice(0, 3).map(file => "/media/static/" + file));
  expect(download).not.toHaveBeenCalled();
});

it("정적 파일이 누락돼도 Storage로 재요청하지 않는다", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
  vi.stubGlobal("window", {});
  vi.stubGlobal("location", { pathname: "/" });
  vi.stubGlobal("navigator", {});
  startGallery({ tower: "namsan" }, { tower: { hero: "tower.webp", sheet: "tower.webp", gallery: [] } });
  expect(await getPlacePhoto("tower")).toBeUndefined();
  expect(download).not.toHaveBeenCalled();
});

const packs: PhotoPack[] = [
  { area: "covers", url: "/covers", sizes: { "gangnam-03": 2, "seongsu-07": 2 } },
  ...Array.from({ length: 9 }, (_, i) => ({
    area: i > 4 ? "gangnam" : "namsan", url: "/pack-" + i, sizes: { ["place-" + i]: 4 },
  })),
];
function visit(pathname: string, saveData = false) {
  const headers: { href: string; fetchPriority: string }[] = [];
  vi.stubGlobal("window", {});
  vi.stubGlobal("location", { pathname });
  vi.stubGlobal("navigator", { connection: { saveData } });
  vi.stubGlobal("document", {
    head: { append: (item: typeof headers[number]) => headers.push(item) },
    createElement: () => ({}),
  });
  const areas = Object.fromEntries(packs.flatMap(p => Object.keys(p.sizes).map(key => [key, p.area])));
  areas["gangnam-03"] = "gangnam";
  startGallery(areas);
  return { headers, gallery: window.placeGallery! };
}

const tag = "a".repeat(32);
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
  const { gallery, headers } = visit("/places/gangnam-03/detail", true);
  await gallery.initial;
  expect(headers).toHaveLength(0);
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
  const { headers } = visit("/places/gangnam-03", true);
  expect(headers).toHaveLength(0);
  expect(await (await getPlacePhoto("gangnam-03"))?.text()).toBe("hero");
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/media/sheet/gangnam-03", "/media/versions"]);
  expect(download).not.toHaveBeenCalled();
});

it.each(["/base", "/my", "/discover", "/", "/onboarding", "/discover/districts/gangnam"])("%s 진입 시 사용하지 않는 지도·사진·버전을 받지 않는다", path => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const { gallery, headers } = visit(path);
  expect(headers).toEqual([]);
  expect(gallery.initial).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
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
