// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { districtTones, outsideTone, waterColor } from "../data/districtColors";
import { publicPoints } from "../data/publicPoints";
import { drawMapTile } from "./mapDesign";
import { prepareGround } from "./mapGeometry";
import { project } from "./streetMap";

vi.mock("@mapbox/vector-tile", () => {
  function layer(kind: string, x: number, type = 3) {
    return {
      extent: 4096, length: 1,
      feature: () => ({
        type, properties: { kind, name: "동호대교", ref: "41" },
        loadGeometry: () => [[{ x, y: 0 }, { x: x + 5, y: 5 }, { x, y: 10 }]],
      }),
    };
  }
  return {
    VectorTile: class {
      layers = {
        land: layer("park", 10), water_polygons: layer("river", 20), streets: layer("primary", 30, 2),
        street_labels: layer("primary", 40, 2), pois: layer("cafe", 50, 1), buildings: layer("building", 60),
      };
    },
  };
});

class TestPath {
  starts: number[] = [];
  moveTo(x: number) { this.starts.push(x); }
  lineTo() {}
  closePath() {}
  rect() {}
}

function target() {
  const canvas = document.createElement("canvas");
  const paint = new Map<number, string>();
  const context = {
    fillStyle: "", strokeStyle: "", fillRect: vi.fn(), setTransform: vi.fn(), save: vi.fn(), restore: vi.fn(), clip: vi.fn(),
    fill(path: TestPath) { for (const x of path.starts) paint.set(x, this.fillStyle); },
    stroke(path: TestPath) { for (const x of path.starts) paint.set(x, this.strokeStyle); },
  };
  vi.spyOn(canvas, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  return { canvas, paint };
}

const request = vi.fn(async () => new Response(new ArrayBuffer(0)));
beforeEach(() => {
  vi.stubGlobal("Worker", undefined);
  vi.stubGlobal("Path2D", TestPath);
  vi.stubGlobal("fetch", request.mockClear());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("표식과 건물 이름을 제외하고 녹지와 수면, 도로만 채색한다", async () => {
  const { canvas, paint } = target();
  await drawMapTile(canvas, 27930, 12693, 15, new AbortController().signal);
  expect(paint).toEqual(new Map([[10, outsideTone.green], [20, waterColor], [30, outsideTone.road]]));
  expect(canvas.getContext("2d")!.clip).not.toHaveBeenCalled();
});

it("권역에 걸친 타일은 외곽선 안쪽만 권역색으로 다시 칠하고 물색은 유지한다", async () => {
  const { canvas, paint } = target();
  const { x, y } = project(publicPoints.get("coex")!, 15);
  await drawMapTile(canvas, Math.floor(x / 256), Math.floor(y / 256), 15, new AbortController().signal);
  expect(canvas.getContext("2d")!.clip).toHaveBeenCalledOnce();
  expect(paint).toEqual(new Map([[10, districtTones.gangnam.green], [20, waterColor], [30, districtTones.gangnam.road]]));
});

it("이웃 타일이 원본 요청을 공유하고 취소된 캔버스에는 그리지 않는다", async () => {
  const old = target(), next = target();
  const controller = new AbortController();
  const signal = new AbortController().signal;
  const first = drawMapTile(old.canvas, 27960, 12693, 15, controller.signal);
  const second = drawMapTile(next.canvas, 27961, 12693, 15, signal);
  controller.abort();
  await Promise.all([first, second]);
  expect(old.canvas.getContext).not.toHaveBeenCalled();
  expect(next.paint.size).toBe(3);
  await drawMapTile(target().canvas, 27960, 12693, 15, signal);
  expect(request).toHaveBeenCalledOnce();
});

it("첫 지도 준비와 실제 렌더링은 같은 원본을 공유하고 외부 타일을 미리 요청하지 않는다", async () => {
  const first = { x: 27952, y: 12688, zoom: 15 };
  prepareGround([first, { ...first, x: first.x + 1 }, { ...first, x: 1 }]);
  const { canvas, paint } = target();
  await drawMapTile(canvas, first.x, first.y, first.zoom, new AbortController().signal);
  expect(request).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledWith("/v8/discovery/ground/12-3494-1586.mvt", expect.anything());
  expect(paint.size).toBe(3);
});

it("원본 응답 오류가 나면 같은 위치를 다시 요청할 수 있다", async () => {
  request.mockResolvedValueOnce(new Response(null, { status: 503 }));
  const { canvas, paint } = target();
  const draw = () => drawMapTile(canvas, 27984, 12693, 15, new AbortController().signal);
  await expect(draw()).rejects.toThrow();
  expect(paint.size).toBe(0);
  await draw();
  expect(request).toHaveBeenCalledTimes(2);
  expect(paint.size).toBe(3);
});
