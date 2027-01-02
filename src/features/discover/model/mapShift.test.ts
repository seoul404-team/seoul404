import { expect, it } from "vitest";
import { coversView, shiftTransform } from "./mapShift";
import { project, screenPoint } from "./streetMap";

const size = { width: 390, height: 740, margin: 64 };
const coex = { lat: 37.5117, lng: 127.059 };

function apply(transform: string, { left, top }: { left: number; top: number }) {
  const m = transform.slice(9, -1).split(",").map(Number);
  const x = left - size.width / 2, y = top - size.height / 2;
  const w = m[3] * x + m[7] * y + m[15];
  return { left: (m[0] * x + m[4] * y + m[12]) / w + size.width / 2, top: (m[1] * x + m[5] * y + m[13]) / w + size.height / 2 };
}

it.each([[16, 16], [16, 16.2], [14.9, 14.7], [17.1, 16.9]])(
  "%s에서 그린 건물을 옮기면 %s의 땅과 같은 자리에 놓인다", (before, after) => {
    const from = project(coex, before);
    const moved = project({ lat: coex.lat + 0.0003, lng: coex.lng - 0.0004 }, after);
    const transform = shiftTransform(from, moved, size);
    for (const [lat, lng] of [[0, 0], [0.002, 0.001], [-0.002, -0.0015]]) {
      const point = { lat: coex.lat + lat, lng: coex.lng + lng };
      const shifted = apply(transform, screenPoint(from, point, size)), real = screenPoint(moved, point, size);
      expect(shifted.left).toBeCloseTo(real.left, 3);
      expect(shifted.top).toBeCloseTo(real.top, 3);
    }
  },
);

it("더 그려 둔 폭을 벗어나거나 많이 확대하면 새로 그린다", () => {
  const from = project(coex, 16);
  expect(coversView(from, { ...from, x: from.x + 30 }, size)).toBe(true);
  expect(coversView(from, { ...from, x: from.x + 90 }, size)).toBe(false);
  expect(coversView(from, project(coex, 16.4), size)).toBe(false);
});
