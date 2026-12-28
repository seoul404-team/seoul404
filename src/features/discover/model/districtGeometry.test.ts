import { expect, it } from "vitest";
import { places } from "../../places";
import { hiddenPreviewPoints } from "../data/hiddenPoints";
import { publicPoints } from "../data/publicPoints";
import { districtAt, districtPixels, districtZoom, inSeoul, pixelWidth, regions } from "./districtGeometry";
import { rotateGround } from "./mapCamera";
import { project, type Coordinates } from "./streetMap";

function areaOf(point: Coordinates) {
  const { x, y } = project(point, districtZoom);
  return districtAt(x, y);
}

it("장소는 자기 권역색 안에 있고 큰길에 맞닿은 세 곳만 색 바로 바깥의 길에 놓인다", () => {
  const points = new Map([...publicPoints, ...hiddenPreviewPoints]);
  expect(points.size).toBe(145);
  const outside = places.filter(p => points.has(p.id) && !areaOf(points.get(p.id)!)).map(p => p.id);
  expect(outside).toHaveLength(3);
  expect(outside).toContain("dasan");
});

it("남산은 산 남쪽까지 이어지고 한강과 권역 밖은 칠하지 않는다", () => {
  expect(areaOf({ lat: 37.5475, lng: 126.992 })).toBe("namsan");
  expect(areaOf({ lat: 37.54179, lng: 126.90431 })).toBeUndefined();
  expect(areaOf({ lat: 37.49, lng: 127.04 })).toBeUndefined();
});

it("서울 경계로 기기 위치를 구분한다", () => {
  for (const point of [...publicPoints.values(), ...hiddenPreviewPoints.values(), { lat: 37.6688, lng: 127.0471 }, { lat: 37.5585, lng: 126.7945 }]) {
    expect(inSeoul(point)).toBe(true);
  }
  // 성남, 과천, 고양, 하남, 부산, 도쿄
  for (const [lat, lng] of [[37.4201, 127.1265], [37.4292, 126.9876], [37.6584, 126.832], [37.5393, 127.2149], [35.1796, 129.0756], [35.6812, 139.7671]]) {
    expect(inSeoul({ lat, lng })).toBe(false);
  }
});

it.each([12, 14, 16])("%i배율에서 픽셀 외곽선은 화면에 똑바로 놓이고 권역 안쪽에서 이웃 타일로 이어진다", zoom => {
  const step = pixelWidth(zoom);
  for (const { id, rings } of regions) {
    const scale = 2 ** (zoom - districtZoom);
    // 외곽선의 한 꼭짓점을 지나는 타일과 오른쪽 타일
    const corner = rings[0].points[0];
    const x = Math.floor(corner.x * scale / 256), y = Math.floor(corner.y * scale / 256);
    const cells = (column: number) => {
      const origin = rotateGround(column * 256, y * 256);
      const { area, outline } = districtPixels(rings, column, y, zoom);
      const split = (runs: typeof area) => new Set(runs.flatMap(([left, top, width, height]) =>
        Array.from({ length: Math.round(width / step) }, (_, i) =>
          [Math.round((left + origin.x) / step) + i, Math.round((top + origin.y) / height)].join())));
      return { area: split(area), outline: split(outline) };
    };
    const here = cells(x), next = cells(x + 1);
    expect(here.outline.size, id).toBeGreaterThan(0);
    for (const cell of here.outline) expect(here.area.has(cell)).toBe(true);
    // 두 타일이 함께 칠하는 칸은 외곽선 여부도 같다.
    for (const cell of here.area) if (next.area.has(cell)) expect(next.outline.has(cell)).toBe(here.outline.has(cell));
  }
});
