import { expect, it, vi } from "vitest";
import { galleryImages } from "./galleryImages";

const api = vi.hoisted(() => ({
  eq: vi.fn().mockReturnThis(), gt: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(), throwOnError: vi.fn(), createSignedUrls: vi.fn(),
}));
vi.mock("../../../shared/api/supabase", () => ({
  getSupabase: () => ({ client: { from: () => api, storage: { from: () => api } } }),
}));

it("장소별 추가 사진만 순서대로 조회하고 동시 요청과 서명 주소를 재사용한다", async () => {
  const rows = ["tower/west.webp", "tower/east.webp"].map(object_path => ({ object_path }));
  api.throwOnError.mockResolvedValue({ data: rows });
  api.createSignedUrls.mockResolvedValue({ data: [...rows].reverse().map(row =>
    ({ path: row.object_path, signedUrl: "/" + row.object_path })) });
  const first = galleryImages("tower");
  expect(galleryImages("tower")).toBe(first);
  const images = await first;
  expect(api.eq).toHaveBeenCalledWith("place_id", "tower");
  expect(api.gt).toHaveBeenCalledWith("sort_order", 0);
  expect(api.order).toHaveBeenCalledWith("sort_order");
  expect(images.map(file => file.path)).toEqual(rows.map(row => row.object_path));
  expect(await galleryImages("tower")).toBe(images);
  expect(api.createSignedUrls).toHaveBeenCalledTimes(1);
  await galleryImages("tower", true);
  expect(api.createSignedUrls).toHaveBeenCalledTimes(2);
});

it("목록 오류 뒤 재조회할 수 있고 대표 사진만 있는 장소는 주소를 발급하지 않는다", async () => {
  api.createSignedUrls.mockClear();
  api.throwOnError.mockRejectedValueOnce(Error("offline")).mockResolvedValue({ data: [] });
  await expect(galleryImages("market")).rejects.toThrow("offline");
  expect(await galleryImages("market")).toEqual([]);
  expect(api.createSignedUrls).not.toHaveBeenCalled();
});

it("한 파일의 주소 발급이 실패해도 다른 사진을 표시하고 다음 조회에서 복구한다", async () => {
  const data = [{ object_path: "market/front.webp" }, { object_path: "market/lane.webp" }];
  api.throwOnError.mockResolvedValue({ data });
  const front = { path: data[0].object_path, signedUrl: "/front" };
  const lane = { path: data[1].object_path, signedUrl: "/lane" };
  api.createSignedUrls.mockResolvedValueOnce({ data: [front, { path: lane.path, error: "missing" }] })
    .mockResolvedValueOnce({ data: [front, lane] });
  expect((await galleryImages("market", true)).map(image => image.url)).toEqual(["/front"]);
  expect((await galleryImages("market")).map(image => image.url)).toEqual(["/front", "/lane"]);
});
