import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { galleryPaths, prepareUnlockedGalleryPaths } from "./galleryImages";
import { setGalleryPhotoSource } from "./photos";

const api = vi.hoisted(() => ({
  eq: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(), gt: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(), abortSignal: vi.fn().mockReturnThis(), throwOnError: vi.fn(),
}));
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: { from: () => api } }),
}));
vi.mock("./photos", () => ({ galleryPhoto: vi.fn(), setGalleryPhotoSource: vi.fn() }));
beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllGlobals());

it("추가 사진 경로를 순서대로 조회하고 진입 전 조회와 화면의 요청을 합친다", async () => {
  const paths = ["tower/west.webp", "tower/east.webp"];
  api.throwOnError.mockResolvedValue({ data: ["tower/cover.webp", ...paths].map(object_path => ({ object_path })) });
  const first = galleryPaths("tower");
  expect(galleryPaths("tower")).toBe(first);
  const result = await first;
  expect(api.eq).toHaveBeenCalledWith("place_id", "tower");
  expect(api.gt).not.toHaveBeenCalled();
  expect(api.order).toHaveBeenCalledWith("sort_order");
  expect(result).toEqual(paths);
  expect(await galleryPaths("tower")).toBe(result);
  expect(api.throwOnError).toHaveBeenCalledTimes(1);
});

it("목록 오류 뒤 재조회할 수 있고 빈 목록도 재사용한다", async () => {
  api.throwOnError.mockRejectedValueOnce(Error("offline")).mockResolvedValue({ data: [] });
  await expect(galleryPaths("market")).rejects.toThrow("offline");
  expect(await galleryPaths("market")).toEqual([]);
  expect(await galleryPaths("market")).toEqual([]);
  expect(api.throwOnError).toHaveBeenCalledTimes(2);
});

it("공개 갤러리 응답의 첫 두 전송본을 곧바로 등록하고 뒷장은 같은 CDN 주소를 쓴다", async () => {
  const tag = "a".repeat(32);
  const names = ["cable/first.webp", "cable/second.webp", "cable/third.webp"];
  const header = new TextEncoder().encode(JSON.stringify(names.map(path => [path, tag, 1])));
  const data = new Uint8Array(header.length + 2);
  data.set(header);
  data.set([1, 2], header.length);
  const requestAlbum = vi.fn(async () => ({ data: data.buffer, indexLength: header.length }));
  vi.stubGlobal("window", { placeGallery: { requestAlbum } });
  expect(await galleryPaths("cable")).toEqual(names);
  expect(requestAlbum).toHaveBeenCalledExactlyOnceWith("cable");
  expect(api.throwOnError).not.toHaveBeenCalled();
  const sources = vi.mocked(setGalleryPhotoSource).mock.calls;
  expect(sources.map(([path, url]) => [path, url])).toEqual(names.map(path =>
    [path, "/media/gallery/cable/" + tag + "/" + path.split("/")[1]]));
  expect(sources.map(([, , blob]) => blob?.size)).toEqual([1, 1, undefined]);
});

it("게스트가 연 숨은 명소는 목록을 한 번 준비하고 공개 CDN에는 조회하지 않는다", async () => {
  const requestAlbum = vi.fn();
  vi.stubGlobal("window", { placeGallery: { requestAlbum } });
  api.throwOnError.mockResolvedValue({ data: [
    { place_id: "cliff", object_path: "cliff/first.webp" },
    { place_id: "ilmi", object_path: "ilmi.webp" },
    { place_id: "cliff", object_path: "cliff/cafe.webp" },
    { place_id: "ilmi", object_path: "ilmi/dinner.webp" },
  ] });
  prepareUnlockedGalleryPaths(["cliff", "ilmi"]);
  expect(await galleryPaths("cliff")).toEqual(["cliff/cafe.webp"]);
  expect(await galleryPaths("ilmi")).toEqual(["ilmi/dinner.webp"]);
  expect(api.in).toHaveBeenCalledWith("place_id", ["cliff", "ilmi"]);
  expect(api.throwOnError).toHaveBeenCalledTimes(1);
  expect(requestAlbum).not.toHaveBeenCalled();
});
