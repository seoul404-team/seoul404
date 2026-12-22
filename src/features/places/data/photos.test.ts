import { afterEach, expect, it, vi } from "vitest";
import { getPlacePhoto } from "./photos";
import { districtPhotos, startFirstPhoto } from "./firstPhoto";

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
  expect(download).toHaveBeenCalledExactlyOnceWith("market.webp");
  expect(await Promise.all(pair)).toEqual([data, data]);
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

it("직접 진입 시 공개 사진 요청을 재사용하고 잠금 장소와 새로고침은 건너뛴다", async () => {
  const data = new Blob(["webp"], { type: "image/webp" });
  const fetch = vi.fn(async () => new Response(data));
  const navigation = { type: "navigate" };
  vi.stubGlobal("window", {});
  vi.stubGlobal("performance", { getEntriesByType: () => [navigation] });
  vi.stubGlobal("fetch", fetch);
  const visit = (pathname: string) => {
    vi.stubGlobal("location", { pathname });
    startFirstPhoto("https://example.test", "test", districtPhotos, ["gangnam-03", "tower"], ["tower"]);
  };
  visit("/places/ilmi/detail");
  visit("/discover/districts/mangwon");
  expect(fetch).not.toHaveBeenCalled();
  visit("/discover/districts/gangnam");
  expect((await getPlacePhoto("gangnam-03"))?.size).toBe(data.size);
  expect(window.firstPlacePhoto).toBeUndefined();
  expect(download).not.toHaveBeenCalled();
  visit("/places/tower/detail");
  expect(fetch).toHaveBeenLastCalledWith("https://example.test/storage/v1/object/place-images/tower.webp", expect.anything());
  navigation.type = "reload";
  visit("/places/tower");
  expect(fetch).toHaveBeenCalledTimes(2);
});
