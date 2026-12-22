import { expect, it } from "vitest";
import { games } from "../../games";
import { areas, places, placePlaceholder } from "./catalog";
import snapshot from "./places.snapshot.json";
import { byId, filterPlaces } from "../model/place";
import { hasMapPoint } from "../../discover/data/map";

it("제공된 장소 149곳과 숨은 명소 32곳을 실제 카탈로그에 반영한다", () => {
  expect(places).toHaveLength(149);
  expect(areas.map((a) => places.filter((p) => p.area === a).length)).toEqual([29, 29, 25, 31, 35]);
  expect(filterPlaces(places, "숨은 명소", () => false)).toHaveLength(32);
  expect(new Set(places.map((p) => p.id)).size).toBe(149);
  for (const p of places) {
    const row = snapshot.find((r) => r.id === p.id)!;
    expect(p.name).toBe(row.name);
    expect(p.hours).toBe(row.opening_hours);
    expect(p.price).toBe(row.representative_price);
    expect(p.mapUrl).toBe(row.map_url);
    if (p.game) expect(areas[games.find((g) => g.code === p.game)!.chapter - 1]).toBe(p.area);
  }
});

it("좌표가 없는 장소도 목록과 상세에서 접근할 수 있지만 임의 핀을 만들지 않는다", () => {
  expect(byId("mangwon-05")?.name).toBe("수바코2");
  expect(hasMapPoint("mangwon-05")).toBe(false);
  expect(byId("mangwon-05")?.thumb).toBe("/v8/pixels/mangwon-05.webp");
});

it("원본에서 공개 장소인 훈훈호떡은 게임과 무관하게 상세 정보가 존재한다", () => {
  expect(byId("hotteok")?.game).toBeUndefined();
  expect(byId("hotteok")?.name).toBe("훈훈호떡");
});

it("장소 요약과 상세에 이미 존재하는 V8 원화 및 썸네일을 연결한다", () => {
  expect(byId("market")).toMatchObject({
    thumb: "/v8/pixels/market.webp",
    preview: "/v8/travel/market.webp",
    cover: "/v8/travel/market.webp",
  });
  expect(byId("hotteok")).toMatchObject({
    thumb: "/v8/pixels/hotteok.webp",
    preview: "/v8/places/hotteok.webp",
    cover: "/v8/places/hotteok.webp",
  });
  expect(byId("tower")).toMatchObject({
    preview: "/v8/travel/tower-preview.webp",
    cover: placePlaceholder,
  });
  const publicImages = new Set(Object.keys(import.meta.glob("/public/v8/{travel,discover,profile,places,pixels}/*.{webp,svg}")));
  for (const place of places) {
    expect(place.thumb).toBe(`/v8/pixels/${place.id}.webp`);
    if (place.game) expect(place.lockedThumb).toBe(`/v8/pixels/${place.id}-locked.webp`);
    for (const image of [place.thumb, place.preview, place.cover, place.lockedThumb]) {
      if (image) expect(publicImages.has("/public" + image), image).toBe(true);
    }
  }
});

it("장소별 WebP 사진은 같은 ID의 요약·상세에 연결된다", () => {
  const photos = Object.keys(import.meta.glob("/public/v8/places/*.webp"));
  expect(photos.length).toBeGreaterThanOrEqual(41);
  for (const file of photos) {
    const id = file.slice("/public/v8/places/".length, -".webp".length);
    const url = file.slice("/public".length);
    expect(byId(id), id).toMatchObject({ thumb: `/v8/pixels/${id}.webp`, preview: url, cover: url });
  }
});

it("본편 15편의 보상과 A/B 추천을 분리하고, 다음 게임을 깨야 하는 장소를 미리 추천하지 않는다", async () => {
  const { recommendationsFor } = await import("./recommendations");
  const { findPlace } = await import("../model/place");
  const completed = new Set<string>();
  const rewards = new Set<string>();
  const suggestions = new Set<string>();
  for (const game of games) {
    const cleared = (code: string) => completed.has(code);
    expect(recommendationsFor(game.code, cleared)).toEqual([]);
    completed.add(game.code);
    const choices = recommendationsFor(game.code, cleared);
    const reward = findPlace(game);
    if (!game.chapter) {
      expect(reward).toBeUndefined();
      expect(choices).toHaveLength(0);
      continue;
    }
    expect(reward?.name).toBe(game.place);
    expect(reward?.area).toBe(areas[game.chapter - 1]);
    expect(reward?.game ?? game.code).toBe(game.code);
    rewards.add(reward!.id);
    expect(choices).toHaveLength(2);
    for (const choice of choices) {
      suggestions.add(choice.name);
      if ("mapUrl" in choice) {
        expect(new URL(choice.mapUrl).origin).toBe("https://www.google.com");
      } else {
        const target = byId(choice.id);
        expect(target).toBeDefined();
        if (target?.game) expect(cleared(target.game)).toBe(true);
      }
    }
  }
  expect(rewards.size).toBe(15);
  expect(suggestions.size).toBe(30);
  expect(places.filter((p) => p.visitOnHold).map((p) => p.name)).toEqual(["산동교자"]);
});
