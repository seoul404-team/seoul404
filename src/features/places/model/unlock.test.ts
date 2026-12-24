import { expect, it } from "vitest";
import { games } from "../../games";
import { initialState, progress, recordRun, viewChapter } from "../../progress/model/progress";
import { areas, places } from "../data/catalog";
import { byId, countOpenPlaces, isPlaceOpen } from "./place";

it("처음부터 개방된 유명한 곳 117곳과 각 지역의 개방 수를 집계한다", () => {
  const { cleared } = progress(initialState());
  expect(countOpenPlaces(places, cleared)).toBe(117);
  expect(areas.map((area) => countOpenPlaces(places.filter((p) => p.area === area), cleared)))
    .toEqual([23, 23, 19, 25, 27]);
  expect(places.every((p) => isPlaceOpen(p, cleared) === !p.game)).toBe(true);
});

it("게임 성공 후 연결된 숨은 명소만 한 번씩 추가 개방한다", () => {
  let state = initialState();
  const count = () => countOpenPlaces(places, progress(state).cleared);
  const opened = (id: string) => isPlaceOpen(byId(id)!, progress(state).cleared);

  expect(count()).toBe(117);
  expect(opened("books")).toBe(true);
  expect(opened("cliff")).toBe(false);
  expect(opened("tower")).toBe(true);
  expect(opened("ilmi")).toBe(false);
  expect(opened("hotteok")).toBe(true);

  state = recordRun(state, games[1], "locked-stage", { stars: 3, score: 1000, unit: "점" });
  expect(count()).toBe(117);
  state = recordRun(state, games[0], "failed", { stars: 0, score: 1, unit: "m" });
  expect(count()).toBe(117);
  state = recordRun(state, games[0], "success", { stars: 1, score: 300, unit: "m" });
  expect(count()).toBe(118);
  expect(opened("jamdubong")).toBe(true);
  expect(opened("ilmi")).toBe(false);
  expect(opened("tower")).toBe(true);
  expect(opened("hotteok")).toBe(true);

  state = recordRun(state, games[0], "replay", { stars: 3, score: 600, unit: "m" });
  expect(count()).toBe(119);
  expect(countOpenPlaces([byId("ilmi")!, byId("ilmi")!], progress(state).cleared)).toBe(1);

  for (const game of games.slice(1, 4)) {
    state = recordRun(state, game, game.code, { stars: 1, score: 1000, unit: "점" });
  }
  // 1-4 보상 공개 장소인 후암동 108계단을 중복 집계하지 않는다.
  expect(count()).toBe(123);
  expect(opened("stair")).toBe(true);
  expect(opened("cliff")).toBe(true);
  expect(opened("books")).toBe(true);
  state = viewChapter(state, 1);
  const mangwon = games.find((game) => game.code === "2-1")!;
  state = recordRun(state, mangwon, "mangwon", { stars: 1, score: 1000, unit: "점" });
  // 이미 열린 훈훈호떡 카드 보상은 장소 개방 수를 다시 증가시키지 않는다.
  expect(count()).toBe(125);
  expect(opened("hotteok")).toBe(true);
  expect(opened("market")).toBe(true);
});

it("모든 본편의 장소별 별 조건을 채우면 전체 장소 147곳이 열린다", () => {
  let state = initialState();
  for (const game of games) {
    state = recordRun(state, game, game.code, { stars: game.code === "1-1" ? 3 : 1, score: 1000, unit: "점" });
    const { pendingChapter } = progress(state);
    if (pendingChapter !== undefined) state = viewChapter(state, pendingChapter);
  }
  const { cleared } = progress(state);
  expect(countOpenPlaces(places, cleared)).toBe(147);
  expect(areas.map((area) => countOpenPlaces(places.filter((p) => p.area === area), cleared)))
    .toEqual([29, 29, 25, 31, 33]);
});
