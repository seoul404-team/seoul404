// @vitest-environment node
import { expect, it } from "vitest";
import { selectStaticPhotos, sourceKey } from "../scripts/static-photo-selection.mjs";

function photo(place_id, sort_order) {
  const object_path = sort_order ? place_id + "/" + sort_order + ".webp" : place_id + ".webp";
  return { place_id, sort_order, object_path };
}

it("순서가 건너뛰어도 같은 장소의 첫 추가 사진만 대표로 올리고 나머지 순서를 유지한다", () => {
  const first = photo("gangnam-03", 2);
  const remaining = [photo("gangnam-03", 3), photo("gangnam-03", 11)];
  const legacy = photo("euljiro-30", 0);
  const rows = [remaining[1], first, legacy, photo("gangnam-03", 0), remaining[0]];
  const selection = selectStaticPhotos(rows);
  expect(selection.get("gangnam-03")).toEqual({ cover: first, gallery: remaining });
  expect(selection.get("euljiro-30")).toEqual({ cover: legacy, gallery: [] });
});

it("기존 등록이 빠졌으면 불완전한 묶음을 만들지 않는다", () => {
  expect(() => selectStaticPhotos([photo("tower", 1)])).toThrow("tower");
});

it("같은 사진이라도 대표 전송본은 기존 갤러리 캐시를 재사용하지 않는다", () => {
  const path = "tower/first.webp";
  expect(sourceKey(path, "tag", true)).not.toBe(sourceKey(path, "tag", false));
});
