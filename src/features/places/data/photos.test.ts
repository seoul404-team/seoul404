import { afterEach, expect, it, vi } from "vitest";
import { getPlacePhoto } from "./photos";
import { districtPhotos, startGallery, type PhotoPack } from "./firstPhoto";

const { download, from } = vi.hoisted(() => {
  const download = vi.fn();
  return { download, from: vi.fn(() => ({ download })) };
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
  startGallery(packs, districtPhotos);
  return { start, headers, gallery: window.placeGallery! };
}

it("첫 표지를 즉시 요청하고 화면 밖 장소까지 한 번씩 준비한다", async () => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response("abcd"));
  vi.stubGlobal("fetch", fetch);
  const { start, gallery, headers } = visit("/discover/districts/gangnam");
  expect(fetch).toHaveBeenCalledExactlyOnceWith("/covers", expect.objectContaining({ priority: "high" }));
  expect(headers).toHaveLength(0);
  await start();
  expect(headers.map((p) => p.href)).toContain("/v8/onboarding/gangnam.webp");
  expect(fetch.mock.calls[1][0]).toBe("/pack-5");
  expect(await (await getPlacePhoto("gangnam-03"))?.text()).toBe("ab");
  expect(await (await getPlacePhoto("seongsu-07"))?.text()).toBe("cd");
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
  expect(fetch).toHaveBeenCalledTimes(packs.length);
  expect(download).not.toHaveBeenCalled();
  expect(gallery.request("ilmi")).toBeUndefined();
});

it("대기열 뒤의 장소를 선택하면 즉시 요청하고 동시 다운로드를 합친다", async () => {
  const fetch = vi.fn(async () => new Response("abcd"));
  vi.stubGlobal("fetch", fetch);
  const { start, gallery, headers } = visit("/discover");
  expect(headers.map((p) => p.href)).toEqual(["/v8/onboarding/gangnam.webp"]);
  await start();
  expect(fetch).toHaveBeenCalledTimes(3);
  const a = gallery.request("place-8");
  const b = gallery.request("place-8");
  expect(fetch).toHaveBeenLastCalledWith("/pack-8", expect.objectContaining({ priority: "high" }));
  expect(fetch).toHaveBeenCalledTimes(4);
  expect(await a).toBe(await b);
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
  expect(fetch).toHaveBeenCalledTimes(packs.length);
});

it("상세 첫 사진이 늦어져도 다른 사진과 지도는 대역폭을 차지하지 않는다", async () => {
  let finish!: (response: Response) => void;
  const first = new Promise<Response>((resolve) => { finish = resolve; });
  const fetch = vi.fn(async (url: string) => url === "/covers" ? first : new Response("abcd"));
  vi.stubGlobal("fetch", fetch);
  const { start, gallery, headers } = visit("/places/gangnam-03/detail");
  const pending = start();
  await Promise.resolve();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(headers).toHaveLength(0);
  expect(await (await gallery.request("place-1"))?.text()).toBe("abcd");
  finish(new Response("abcd"));
  await pending;
  expect(fetch.mock.calls[2][0]).toBe("/pack-5");
  expect(headers.map((p) => p.fetchPriority)).toEqual(["low", "low"]);
  await vi.waitFor(() => expect(gallery.ready.size).toBe(11));
});

it("절약 모드에서는 선택한 묶음만 받고 손상된 응답은 Storage로 복구한다", async () => {
  const fetch = vi.fn(async () => new Response("truncated"));
  const data = new Blob(["fallback"], { type: "image/webp" });
  vi.stubGlobal("fetch", fetch);
  download.mockResolvedValueOnce({ data, error: null });
  const { start } = visit("/places/gangnam-03/detail", true);
  expect(start).toBeUndefined();
  expect(await getPlacePhoto("gangnam-03")).toBe(data);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(download).toHaveBeenCalledExactlyOnceWith("gangnam-03.webp");
});
