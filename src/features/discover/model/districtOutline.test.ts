import { expect, it } from "vitest";
import { districtOutlines } from "../../../shared/assets/districts";
import { publicPoints } from "../data/publicPoints";
import { regions } from "./districtGeometry";
import { districtSilhouette } from "./districtOutline";
import { atTileZoom, project, viewport, type View } from "./streetMap";

type Cover = Parameters<NonNullable<ReturnType<typeof districtSilhouette>>["cover"]>;

function draw(view: View, ...buildings: Cover[]) {
  const colors = new Set<string>();
  const points: [number, number][] = [];
  const add = (x: number, y: number) => points.push([x, y]);
  const ctx = { fillStyle: "", beginPath() {}, closePath() {}, fill() { colors.add(this.fillStyle); }, moveTo: add, lineTo: add };
  const silhouette = districtSilhouette(view, viewport);
  for (const building of buildings) silhouette?.cover(...building);
  silhouette?.draw(ctx as unknown as CanvasRenderingContext2D);
  return { colors, points };
}

const cx = viewport.width / 2, cy = viewport.height / 2;
const border = (id: string) => {
  const { x, y } = regions.find(region => region.id === id)!.rings[0].points[0];
  return atTileZoom({ x, y, zoom: 14 }, 17);
};

it.each([15, 15.7, 17, 19])("%f배율로 권역 경계를 보면 외곽선이 경계를 지나간다", zoom => {
  for (const { id, rings } of regions) {
    const { x, y } = rings[0].points[0];
    const { colors, points } = draw(atTileZoom({ x, y, zoom: 14 }, zoom));
    expect(colors, id).toContain(districtOutlines[id]);
    expect(Math.min(...points.map(([left, top]) => Math.hypot(left - cx, top - cy))), id).toBeLessThan(16);
  }
});

it("경계 위로 솟은 권역 건물은 외곽선 안에 함께 들어간다", () => {
  const view = border("gangnam");
  const base = [cx - 30, cy + 20, cx + 30, cy + 20, cx + 30, cy - 20, cx - 30, cy - 20];
  const near = (points: [number, number][], x: number, y: number) => points.some(([left, top]) => Math.hypot(left - x, top - y) < 10);
  const { points } = draw(view, [base, 200, "gangnam"]);
  expect(near(points, cx - 30, cy - 220)).toBe(true);
  expect(near(points, cx + 30, cy - 220)).toBe(true);
  // 건물 몸통 한가운데에는 선이 지나가지 않는다.
  expect(near(points, cx, cy - 60)).toBe(false);
});

it("권역 한가운데를 가까이 보면 외곽선을 그리지 않는다", () => {
  expect(districtSilhouette(project(publicPoints.get("tower")!, 18), viewport)).toBeUndefined();
});
