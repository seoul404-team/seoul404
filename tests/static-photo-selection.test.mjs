// @vitest-environment node
import { expect, it } from "vitest";
import { selectStaticPhotos, sourceKey } from "../scripts/static-photo-selection.mjs";

function photo(place_id, sort_order) {
  const object_path = sort_order ? place_id + "/" + sort_order + ".webp" : place_id + ".webp";
  return { place_id, sort_order, object_path };
}

it("순서가 건너뛰어도 같은 장소의 첫 추가 사진만 대표로 올리고 나머지 순서를 유지한다", () => {
  const first = photo("tower", 2);
  const remaining = [photo("tower", 3), photo("tower", 11)];
  const legacy = photo("market", 0);
  const rows = [remaining[1], first, legacy, photo("tower", 0), remaining[0]];
  const selection = selectStaticPhotos(rows);
  expect(selection.get("tower")).toEqual({ cover: first, gallery: remaining });
  expect(selection.get("market")).toEqual({ cover: legacy, gallery: [] });
});

it("봉은사는 대표 사진과 추가 사진 두 장을 모두 유지하고 철공소 골목은 기존 대표만 표시한다", () => {
  const temple = photo("gangnam-03", 0);
  const gallery = [photo("gangnam-03", 2), photo("gangnam-03", 3)];
  const alley = photo("euljiro-30", 0);
  const selection = selectStaticPhotos([gallery[1], alley, temple, gallery[0]]);
  expect(selection.get("gangnam-03")).toEqual({ cover: temple, gallery });
  expect(selection.get("euljiro-30")).toEqual({ cover: alley, gallery: [] });
});

it("기존 대표가 비공개여도 승격된 대표와 갤러리는 그대로 유지한다", () => {
  const rows = [photo("tower", 3), photo("tower", 1)];
  expect(selectStaticPhotos(rows)).toEqual(selectStaticPhotos([...rows, photo("tower", 0)]));
  expect(() => selectStaticPhotos([photo("gangnam-03", 2)])).toThrow("gangnam-03");
  expect(() => selectStaticPhotos([photo("euljiro-30", 1)])).toThrow("euljiro-30");
  expect(() => selectStaticPhotos([{ ...photo("tower", 1), object_path: "other/1.webp" }])).toThrow("tower");
});

it("같은 사진이라도 대표 전송본은 기존 갤러리 캐시를 재사용하지 않는다", () => {
  const path = "tower/first.webp";
  expect(sourceKey(path, "tag", true)).not.toBe(sourceKey(path, "tag", false));
});
