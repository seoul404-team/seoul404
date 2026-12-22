import { afterEach, expect, it, vi } from "vitest";
import { getPlacePhoto } from "./photos";

const { download, from } = vi.hoisted(() => {
  const download = vi.fn();
  return { download, from: vi.fn(() => ({ download })) };
});
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: { storage: { from } } }),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

it("사진 경로 목록이나 서명 URL 없이 한 번만 받고, 캐시 만료 후 다시 받는다", async () => {
  vi.useFakeTimers();
  const data = new Blob(["webp"], { type: "image/webp" });
  download.mockResolvedValue({ data, error: null });
  const load = () => getPlacePhoto("market");
  expect(await Promise.all([load(), load()])).toEqual([data, data]);
  expect(await load()).toBe(data);
  expect(from).toHaveBeenCalledWith("place-images");
  expect(download).toHaveBeenCalledWith("market.webp");
  expect(download).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(30 * 60_000);
  expect(await load()).toBe(data);
  expect(download).toHaveBeenCalledTimes(2);
});

it("잘못된 경로는 요청하지 않고 일시적인 실패는 캐시하지 않는다", async () => {
  expect(await getPlacePhoto("../hotteok")).toBeUndefined();
  expect(download).not.toHaveBeenCalled();
  const data = new Blob(["photo"], { type: "image/webp" });
  download.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ data, error: null });
  expect(await getPlacePhoto("hotteok")).toBeUndefined();
  expect(await getPlacePhoto("hotteok")).toBe(data);
  expect(download).toHaveBeenCalledTimes(2);
});
