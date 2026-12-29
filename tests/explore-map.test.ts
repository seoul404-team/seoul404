import { expect, it } from "vitest";
import { chapterAt, fogHeight, roadAt, roadDistance, roadLength } from "../src/features/explore/data/mapPoints";
import { stagePicture } from "../src/features/explore/model/pixelArt";
import { games } from "../src/features/games";

it("길을 따라가면 게임 순서대로 지점을 지난다", () => {
  const stops = games.map((game) => roadDistance(game.code));
  expect(stops).toEqual([...stops].sort((a, b) => a - b));
  expect(new Set(stops).size).toBe(games.length);
  expect(roadAt(0)).toEqual({ x: 126, y: 3338 });
  expect(roadAt(roadLength)).toEqual({ x: 254, y: 880 });
  expect(roadAt(roadDistance("3-1"))).toEqual({ x: 226, y: 2380 });
});

it("모든 게임 지점은 자기 동네에 있고, 안개는 열린 동네를 덮지 않는다", () => {
  for (const game of games) {
    const { y } = roadAt(roadDistance(game.code));
    expect(chapterAt(y)).toBe(game.chapter);
    expect((parseFloat(fogHeight(game.chapter)) / 100) * 3600).toBeLessThan(y);
  }
});

it("버튼 그림은 번호, 상태, 선택 여부에 따라 달라진다", () => {
  const pictures = [
    stagePicture("1-1", "open"), stagePicture("1-2", "open"), stagePicture("1-1", "done"),
    stagePicture("1-1", "locked"), stagePicture("1-1", "open", true),
  ];
  expect(new Set(pictures).size).toBe(pictures.length);
});

it("완료한 게임 버튼만 고른 포포의 색을 따라간다", () => {
  expect(stagePicture("1-1", "done", false, 4)).toContain("893fff");
  expect(stagePicture("1-1", "done", false, 0)).toContain("d4fc4f");
  expect(stagePicture("1-1", "open", false, 4)).toBe(stagePicture("1-1", "open", false, 0));
});
