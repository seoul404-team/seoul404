import { afterEach, expect, it, vi } from "vitest";
import { getPlacePhoto, loadPhotoPaths } from "./photos";

const { download, from, range } = vi.hoisted(() => {
  const download = vi.fn();
  const range = vi.fn(async () => ({
    data: [
      { place_id: "market", object_path: "photo-market.webp" },
      { place_id: "hotteok", object_path: "hotteok.webp" },
    ],
    error: null,
  }));
  return { download, range, from: vi.fn(() => ({ download })) };
});
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: {
    from: () => ({ select: () => ({ order: () => ({ range }) }) }),
    storage: { from },
  } }),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

it("동시 요청은 DB 경로와 사진을 한 번씩만 읽고 만료되면 다시 받는다", async () => {
  vi.useFakeTimers();
  const data = new Blob(["webp"], { type: "image/webp" });
  download.mockResolvedValue({ data, error: null });
  const paths = loadPhotoPaths();
  const load = () => getPlacePhoto("market");
  expect(await Promise.all([load(), load()])).toEqual([data, data]);
  expect(await load()).toBe(data);
  await paths;
  expect(range).toHaveBeenCalledTimes(1);
  expect(from).toHaveBeenCalledWith("place-images");
  expect(download).toHaveBeenCalledWith("photo-market.webp");
  expect(download).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(30 * 60_000);
  expect(await load()).toBe(data);
  expect(download).toHaveBeenCalledTimes(2);
  expect(range).toHaveBeenCalledTimes(2);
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
