import { expect, it } from "vitest";
import { popoUnified } from "../ui/popoUnified";

function dots(paths: Record<string, string>) {
  const pixels: string[][] = Array.from({ length: 44 }, () => Array(44).fill(""));
  for (const [color, path] of Object.entries(paths)) {
    if (color !== "currentColor") expect(color).toMatch(/^#[a-f0-9]{6}$/);
    const runs = [...path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3Z/g)];
    expect(runs.map(run => run[0]).join("")).toBe(path);
    for (const run of runs) {
      const [left, y, width] = run.slice(1).map(Number);
      for (let x = left; x < left + width; x++) {
        if (pixels[y]?.[x] !== "") throw Error(`중복되거나 잘린 도트 (${x}, ${y})`);
        pixels[y][x] = color;
      }
    }
  }
  return pixels;
}

it("갸우뚱할 때 모든 방향과 옷의 목 아래 도트는 움직이지 않는다", () => {
  expect(popoUnified).toHaveLength(5);
  for (const view of popoUnified) {
    expect(view).toHaveLength(8);
    for (const [normal, tilted] of view) {
      const before = dots(normal);
      const after = dots(tilted);
      expect(after.slice(30)).toEqual(before.slice(30));
      expect(tilted.currentColor === normal.currentColor).toBe(false);
      for (const pose of [before, after]) {
        expect(pose[29].filter((v, x) => v && pose[30][x]).length).toBeGreaterThan(12);
      }
    }
  }
});

it("정면과 양쪽 옆모습에서 갸우뚱해도 눈동자와 털 사이의 흰 테두리가 끊어지지 않는다", () => {
  // 오른쪽은 왼쪽 전신 도트를 좌우 반전해서 표시한다.
  for (const view of [0, 2]) {
    for (const [, tilt] of popoUnified[view]) {
      const pixels = dots(tilt);
      for (let y = 16; y < 30; y++) {
        for (const [x, color] of pixels[y].entries()) {
          if (color !== "#000000") continue;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (pixels[y + dy][x + dx] === color) continue;
            expect(pixels[y + dy][x + dx]).toBe("#faf9fa");
            expect(pixels[y + 2 * dy][x + 2 * dx]).toBe("#faf9fa");
          }
        }
      }
    }
  }
});

it("일곱 벌은 원래 실루엣 안에서 등 끝까지 털색을 대체하고 발·꼬리를 남긴다", () => {
  for (const view of popoUnified) {
    for (const pose of [0, 1]) {
      const bare = dots(view[7][pose]);
      const mask = bare.map(row => row.map(Boolean));
      for (const garment of view.slice(0, 7)) {
        const dressed = dots(garment[pose]);
        expect(dressed.map(row => row.map(Boolean))).toEqual(mask);
        expect(dressed.slice(0, 30)).toEqual(bare.slice(0, 30));
        expect(dressed.slice(42)).toEqual(bare.slice(42));
        for (let y = 30; y < 38; y++) {
          const row = bare[y];
          const start = row.findIndex(Boolean);
          const end = row.indexOf("", start);
          for (let x = start; x < end; x++) {
            if (dressed[y][x] === "currentColor") throw Error(`노출된 등 도트 (${x}, ${y})`);
          }
          expect(dressed[y].slice(end)).toEqual(row.slice(end));
        }
      }
    }
  }
});
