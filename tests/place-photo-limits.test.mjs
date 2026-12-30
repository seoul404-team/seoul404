// @vitest-environment node
import { expect, it } from "vitest";
import { addPhotoLimits } from "../scripts/place-photo-limits.mjs";

const hidden = { unlock_game_code: "1-1" };
const visible = { unlock_game_code: null };
const shared = { hero: "hero.webp", sheet: "hero.webp", gallery: [] };

it("숨은 명소의 시트가 대표 사진을 재사용하면 960px까지 허용한다", () => {
  const limits = new Map();
  addPhotoLimits(limits, hidden, shared);
  expect(limits).toEqual(new Map([["hero.webp", 960]]));
});

it("공개 장소는 대표 사진과 시트가 같아도 640px를 적용한다", () => {
  const limits = new Map();
  addPhotoLimits(limits, visible, shared);
  expect(limits.get(shared.hero)).toBe(640);
});

it("숨은 명소도 별도 시트와 갤러리에는 640px를 적용한다", () => {
  const limits = new Map();
  addPhotoLimits(limits, hidden, { ...shared, sheet: "sheet.webp", gallery: ["extra.webp"] });
  expect(Object.fromEntries(limits)).toEqual({ "hero.webp": 960, "sheet.webp": 640, "extra.webp": 640 });
});

it("갤러리와 다른 장소의 대표 사진이 같으면 등록 순서와 관계없이 640px를 적용한다", () => {
  const album = { hero: "other.webp", sheet: "small.webp", gallery: [shared.hero] };
  for (const order of [[shared, album], [album, shared]]) {
    const limits = new Map();
    for (const photo of order) addPhotoLimits(limits, hidden, photo);
    expect(limits.get(shared.hero)).toBe(640);
  }
});
