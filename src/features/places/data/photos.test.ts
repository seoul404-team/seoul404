import { afterEach, expect, it, vi } from "vitest";
import { getPlacePhoto } from "./photos";
import { districtPhotos, startGallery, type PhotoPack } from "./firstPhoto";

const { download, from, list } = vi.hoisted(() => {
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
  startGallery(areas, districtPhotos);
  return { start, headers, gallery: window.placeGallery! };
}

const tag = "a".repeat(32);
const backgroundArt = ["/v8/travel/map.webp", "/v8/onboarding/gangnam.webp"];
const reply = () => new Response("hero", { headers: { "Content-Type": "image/webp", "X-Photo-Tag": tag } });
function data(url: string) {
  if (url === "/media/versions") return Response.json({
    tags: Object.fromEntries(packs.flatMap(p => Object.keys(p.sizes).map(key => [key, tag]))),
    packs: Object.fromEntries(packs.map(p => [p.url, p])),
  });
  return url.startsWith("/media/") ? reply() : new Response("abcd");
}

it("첫 표지를 즉시 요청하고 화면 밖 장소까지 준비하며 잠긴 사진은 제외한다", async () => {
  const fetch = vi.fn(async (url: string) => data(url));
  vi.stubGlobal("fetch", fetch);
  const { start, gallery, headers } = visit("/discover/districts/gangnam");
  expect(fetch).toHaveBeenNthCalledWith(1, "/media/hero/gangnam-03", expect.objectContaining({ priority: "high" }));
  await gallery.initial;
  await start();
  expect(headers.map((p) => p.href)).toContain("/v8/onboarding/gangnam.webp");
  expect(fetch.mock.calls[3][0]).toBe("/pack-5");
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
  expect(await (await getPlacePhoto("gangnam-03"))?.text()).toBe("hero");
  expect(await (await getPlacePhoto("seongsu-07"))?.text()).toBe("cd");
  expect(fetch).toHaveBeenCalledTimes(packs.length + 2);
  expect(download).not.toHaveBeenCalled();
  expect(gallery.request("ilmi")).toBeUndefined();
});

it("첫 사진이 지연되어도 선택한 곳은 대기열을 건너뛰며 동시 요청을 합친다", async () => {
  let finish!: (response: Response) => void;
  const first = new Promise<Response>(resolve => { finish = resolve; });
  const fetch = vi.fn(async (url: string) => url === "/media/hero/gangnam-03" ? first : data(url));
  vi.stubGlobal("fetch", fetch);
  const { start, gallery, headers } = visit("/places/gangnam-03/detail");
  const pending = start();
  await gallery.initial;
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(headers).toHaveLength(0);
  const a = gallery.request("place-8");
  expect(gallery.request("place-8")).toBe(a);
  expect(fetch).toHaveBeenLastCalledWith("/media/hero/place-8", expect.objectContaining({ priority: "high" }));
  expect(await (await a)?.text()).toBe("hero");
  finish(reply());
  await pending;
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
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

it("발견 카드가 개별 응답을 기다리는 중에 같은 사진 묶음이 도착하면 즉시 사용한다", async () => {
  let signal: AbortSignal | undefined;
  const fetch = vi.fn(async (url: string, options: RequestInit) => {
    if (url !== "/media/sheet/place-0") return data(url);
    signal = options.signal!;
    return new Promise<Response>((_, reject) => signal!.addEventListener("abort", () => reject(new Error("cancelled"))));
  });
  vi.stubGlobal("fetch", fetch);
  const { start, gallery, headers } = visit("/discover");
  const result = gallery.request("place-0")!;
  expect(signal?.aborted).toBe(false);
  await gallery.initial;
  expect(headers).toHaveLength(0);
  expect(fetch).toHaveBeenCalledWith("/pack-0", expect.anything());
  await start();
  expect(headers.map(item => item.href)).toEqual(backgroundArt);
  expect(await (await result)?.text()).toBe("abcd");
  expect(signal?.aborted).toBe(true);
  expect(gallery.ready.get("place-0")).toBe(await result);
});

it("화면에 보이는 카드가 포함된 묶음을 다른 동네 표지와 화면 밖 카드보다 먼저 받는다", async () => {
  const fetch = vi.fn(async (url: string) => data(url));
  vi.stubGlobal("fetch", fetch);
  const { gallery } = visit("/discover");
  gallery.prioritize("namsan", ["place-4"]);
  await gallery.initial;
  expect(fetch.mock.calls[1][0]).toBe("/pack-4");
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
  expect(fetch).toHaveBeenCalledTimes(packs.length + 1);
});

it("로컬 발견 진입 시 실제 좌표가 화면 안에 있는 공개 카드만 한 번씩 준비한다", async () => {
  vi.resetModules();
  const { cachedPhoto, getPlacePhoto } = await import("./photos");
  const location = { pathname: "/discover" };
  vi.stubGlobal("window", { setInterval: vi.fn(), location });
  vi.stubGlobal("location", location);
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("document", new EventTarget());
  list.mockResolvedValue({ data: ["tower", "mokmyeok", "ilmi", "market", "huam"].map(id =>
    ({ name: id + ".webp", metadata: { eTag: tag } })) });
  const photo = new Blob(["photo"], { type: "image/webp" });
  download.mockResolvedValue({ data: photo, error: null });
  await import("../../../startPhotos");
  await vi.waitFor(() => expect(cachedPhoto("mokmyeok")).toBe(photo));
  expect(await getPlacePhoto("tower")).toBe(photo);
  expect(await getPlacePhoto("mokmyeok")).toBe(photo);
  expect(download.mock.calls.map(([path]) => path).sort()).toEqual(["mokmyeok.webp", "tower.webp"]);
});

it.each(["/", "/onboarding"])("%s 재생 중에는 첫 프레임 이후 유휴 시간에 한 묶음만 요청한다", async (path) => {
  let finish!: (response: Response) => void;
  const pending = new Promise<Response>(resolve => { finish = resolve; });
  const fetch = vi.fn(async (url: string) => url === "/covers" ? pending : data(url));
  vi.stubGlobal("fetch", fetch);
  const { start, headers, gallery } = visit(path);
  const idle: (() => void)[] = [];
  Object.assign(window, { requestIdleCallback: (callback: () => void) => idle.push(callback) });
  await gallery.initial;
  expect(start).toBeUndefined();
  expect(headers).toHaveLength(0);
  gallery.warmSplash();
  gallery.warmSplash();
  expect(headers.map(item => item.href)).toEqual(backgroundArt);
  expect(headers.every(h => h.fetchPriority === "low")).toBe(true);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(idle).toHaveLength(1);
  idle.shift()!();
  await Promise.resolve();
  expect(fetch).toHaveBeenLastCalledWith("/covers", expect.objectContaining({ priority: "low" }));
  expect(fetch).toHaveBeenCalledTimes(2);
  gallery.finishSplash();
  gallery.finishSplash();
  expect(fetch).toHaveBeenCalledTimes(4);
  finish(new Response("abcd"));
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
  expect(fetch).toHaveBeenCalledTimes(packs.length + 1);
});

it("데이터 절약 중에는 스플래시에서 지도와 사진 묶음을 요청하지 않는다", async () => {
  const fetch = vi.fn(async (url: string) => data(url));
  vi.stubGlobal("fetch", fetch);
  const { start, headers, gallery } = visit("/", true);
  await gallery.initial;
  gallery.warmSplash();
  gallery.finishSplash();
  expect(start).toBeUndefined();
  expect(headers).toHaveLength(0);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("유휴 콜백이 없으면 사진 묶음은 다음 프레임으로 미루고 지도 타일은 미리 받지 않는다", async () => {
  const fetch = vi.fn(async (url: string) => data(url));
  vi.stubGlobal("fetch", fetch);
  const { gallery, headers } = visit("/onboarding");
  const frames: (() => void)[] = [];
  Object.assign(window, { requestAnimationFrame: (fn: () => void) => frames.push(fn) });
  gallery.warmSplash();
  await gallery.initial;
  expect(headers.map(item => item.href)).toEqual(backgroundArt);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(frames).toHaveLength(1);
  frames.shift()!();
  await Promise.resolve();
  expect(fetch).toHaveBeenCalledTimes(2);
  gallery.finishSplash();
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
});
