// @vitest-environment jsdom
import "./explorationSession";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { paths } from "../src/shared/navigation/paths";
import {
  accuracyRadius, maxZoom, minZoomFor, move, project, screenPoint, seoul,
  validCoordinates, viewport, visibleTiles, zoomAt,
} from "../src/features/discover/model/streetMap";
import { mapCamera, pitch } from "../src/features/discover/model/mapCamera";
import { drawMapTile } from "../src/features/discover/model/mapDesign";

vi.mock(import("../src/features/discover/model/mapDesign"), async original => ({
  ...await original(),
  drawMapTile: vi.fn(() => new Promise<void>(() => {})),
}));

HTMLElement.prototype.scrollTo = () => {};
const landmarks = new Map([
  ["tower", { lat: 37.55130, lng: 126.98826 }],
  ["market", { lat: 37.55717, lng: 126.90582 }],
  ["coex", { lat: 37.51185, lng: 127.05924 }],
  ["forest", { lat: 37.54430, lng: 127.04150 }],
  ["euljiro-01", { lat: 37.56927, lng: 126.99528 }],
]);
const fetchPoints = vi.fn(async () => landmarks);
vi.mock("../src/features/discover/data/mapPoints", () => ({ fetchMapPoints: fetchPoints }));
let createSeoulRoutes: typeof import("../src/app/router").createSeoulRoutes;
beforeEach(async () => {
  localStorage.clear();
  // 터치 기기로 인식되면 숨은 명소가 처음부터 열린다.
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query !== "(pointer: coarse)" && query !== "(display-mode: standalone)" }));
  fetchPoints.mockClear();
  vi.mocked(drawMapTile).mockClear();
  vi.resetModules();
  ({ createSeoulRoutes } = await import("../src/app/router"));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function visit(url: string, state?: object) {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname: url, state }] });
  render(<RouterProvider router={router} />);
  return router;
}

it("최저 배율부터 최대 배율까지 카메라 기울기와 화면 좌표가 일치한다", () => {
  for (const [zoom, angle] of [[10, 20], [12, 20], [13, 20], [14, 27.5], [15, 35], [16, 35], [19, 40]]) {
    expect(pitch(zoom)).toBe(angle);
    const camera = mapCamera(zoom, viewport);
    const offset = { x: 165, y: -210 };
    const ground = camera.ground(offset);
    const projected = camera.screen(ground.x, ground.y);
    expect(projected.left).toBeCloseTo(215 + offset.x);
    expect(projected.top).toBeCloseTo(408 + offset.y);
  }
});

function tileZoom(map: HTMLElement) {
  return Number(map.querySelector<HTMLCanvasElement>("canvas.osm-tile")!.dataset.tile!.split("/")[0]);
}

function tilePositions(map: HTMLElement) {
  return Array.from(map.querySelectorAll<HTMLCanvasElement>("canvas.osm-tile"),
    tile => [tile.dataset.tile, tile.style.left, tile.style.top, tile.parentElement?.style.transform]);
}

it("공유한 서울 중심과 배율에서 화면에 닿는 타일 좌표만 계산한다", () => {
  expect(seoul).toEqual(project({ lat: 37.5182, lng: 126.9817 }, 12));
  const tiles = visibleTiles(seoul);
  expect(tiles).toHaveLength(13);
  expect(tiles[0]).toMatchObject({ id: "12/3492/1584", x: 3492, y: 1584 });
  const camera = mapCamera(seoul.zoom, viewport);
  for (let x = 0; x < viewport.width; x += 10) {
    for (let y = 0; y < viewport.height; y += 10) {
      const point = camera.ground({ x: x - viewport.width / 2, y: y - viewport.height / 2 });
      const left = point.x + viewport.width / 2, top = point.y + viewport.height / 2;
      expect(tiles.some(tile => left >= tile.left && left < tile.left + 256 &&
        top >= tile.top && top < tile.top + 256)).toBe(true);
    }
  }
  expect(new Set(tiles.map(({ id }) => id)).size).toBe(tiles.length);
  expect(zoomAt(seoul, 200).zoom).toBe(maxZoom);
  expect(zoomAt(seoul, -200).zoom).toBe(minZoomFor(viewport));
  expect(validCoordinates({ lat: 90, lng: 20 })).toBe(false);
  expect(validCoordinates({ lat: 37, lng: NaN })).toBe(false);
});

it("접힌 시트 위 34px에도 타일을 그리되 기존 지도의 좌표는 유지한다", () => {
  const extraBottom = 34;
  const tiles = visibleTiles(seoul, { ...viewport, extraBottom });
  for (const tile of visibleTiles(seoul)) expect(tiles).toContainEqual(tile);
  const camera = mapCamera(seoul.zoom, viewport);
  for (const x of [0, viewport.width / 2, viewport.width - 1]) {
    const point = camera.ground({ x: x - viewport.width / 2, y: viewport.height / 2 + extraBottom - 1 });
    const left = point.x + viewport.width / 2, top = point.y + viewport.height / 2;
    expect(tiles.some(tile => left >= tile.left && left < tile.left + 256 &&
      top >= tile.top && top < tile.top + 256)).toBe(true);
  }
});

it("드래그와 핀치 확대 후에도 같은 지점을 기준으로 좌표와 정확도 반경을 계산한다", () => {
  const tower = landmarks.get("tower")!;
  const pin = screenPoint(seoul, tower);
  const anchor = { x: pin.left - 215, y: pin.top - 408 };
  const zoomed = screenPoint(zoomAt(seoul, 2, anchor), tower);
  expect(zoomed.left).toBeCloseTo(pin.left);
  expect(zoomed.top).toBeCloseTo(pin.top);
  const moved = screenPoint(move(seoul, 45, -61), tower);
  const camera = mapCamera(seoul.zoom, viewport);
  const ground = camera.ground(anchor);
  const expected = camera.screen(ground.x - 45, ground.y + 61);
  expect(moved.left).toBeCloseTo(expected.left);
  expect(moved.top).toBeCloseTo(expected.top);
  const fix = { ...tower, accuracy: 20 };
  expect(accuracyRadius(fix, 16)).toBeCloseTo(accuracyRadius(fix, 15) * 2);
});

it.each([[430, 816], [375, 551], [390, 728]])("%i×%i 화면에서 어느 방향으로 끌어도 서울과 맞닿은 경기도를 벗어나지 않는다", (width, height) => {
  const size = { width, height };
  const northWest = project({ lat: 37.8, lng: 126.62 }, 0), southEast = project({ lat: 37.32, lng: 127.34 }, 0);
  for (const zoom of [minZoomFor(size), 14, 17]) {
    const start = zoomAt(seoul, zoom - seoul.zoom, undefined, size);
    for (const [dx, dy] of [[-1e6, -1e6], [1e6, -1e6], [1e6, 1e6], [-1e6, 1e6]]) {
      const view = move(start, dx, dy, size);
      const camera = mapCamera(zoom, size);
      for (const x of [-width / 2, width / 2]) for (const y of [-height / 2, height / 2]) {
        const ground = camera.ground({ x, y });
        const scale = 2 ** zoom;
        expect((view.x + ground.x) / scale).toBeGreaterThanOrEqual(northWest.x - 1e-6);
        expect((view.x + ground.x) / scale).toBeLessThanOrEqual(southEast.x + 1e-6);
        expect((view.y + ground.y) / scale).toBeGreaterThanOrEqual(northWest.y - 1e-6);
        expect((view.y + ground.y) / scale).toBeLessThanOrEqual(southEast.y + 1e-6);
      }
    }
  }
});

it("마우스 휠과 터치패드 핀치는 같은 배율과 위치로 이동한다", async () => {
  const router = visit(paths.discover);
  const map = await screen.findByLabelText("지도 영역");
  map.getBoundingClientRect = () => new DOMRect(10, 20, 215, 408);
  const tiles = () => tilePositions(map);
  const initial = tiles();
  function wheel(target: HTMLElement, deltaY: number, ctrlKey: boolean, timeStamp: number) {
    const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY, ctrlKey, clientX: 95, clientY: 130 });
    Object.defineProperty(event, "timeStamp", { value: timeStamp });
    return fireEvent(target, event);
  }

  expect(wheel(map, -100, false, 1000)).toBe(false);
  const enlarged = tiles();
  expect(enlarged).not.toEqual(initial);
  expect(wheel(map, 4, true, 1200)).toBe(false);
  expect(tiles()).toEqual(initial);
  expect(wheel(map, -4, true, 1400)).toBe(false);
  expect(tiles()).toEqual(enlarged);
  expect(wheel(map, -4, true, 1420)).toBe(false);
  expect(tiles()).toEqual(enlarged);
  expect(wheel(document.body, -4, true, 1600)).toBe(true);
  expect(tiles()).toEqual(enlarged);
  router.dispose();
});

it("Safari의 핀치로도 브라우저 대신 지도가 확대·축소된다", async () => {
  const router = visit(paths.discover);
  const map = await screen.findByLabelText("지도 영역");
  function gesture(type: string, scale = 1) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "scale", { value: scale });
    return fireEvent(map, event);
  }

  const level = tileZoom(map);
  expect(gesture("gesturestart")).toBe(false);
  expect(gesture("gesturechange", 1.1)).toBe(false);
  expect(tileZoom(map)).toBe(level);
  expect(gesture("gesturechange", 1.3)).toBe(false);
  expect(tileZoom(map)).toBe(level + 1);
  expect(gesture("gesturechange", 0.98)).toBe(false);
  expect(tileZoom(map)).toBe(level);
  expect(gesture("gestureend")).toBe(false);
  router.dispose();
});

it.each(["브라우저 뒤로", "지도에서 보기"])("상세에서 %s로 돌아오면 같은 지도 중심과 배율을 복원한다", async method => {
  const router = visit(paths.discover, { mapArea: "namsan" });
  const map = screen.getByLabelText("지도 영역");
  fireEvent.click(within(map).getByRole("button", { name: "N서울타워" }));
  const summary = within(await screen.findByLabelText("장소 요약"));
  fireEvent.keyDown(map, { key: "+" });
  fireEvent.keyDown(map, { key: "ArrowRight" });
  const moved = tilePositions(map);
  fireEvent.click(summary.getByRole("button", { name: "N서울타워" }));
  const returnToMap = await screen.findByRole("link", { name: "지도에서 보기" });
  if (method === "브라우저 뒤로") await act(() => router.navigate(-1));
  else fireEvent.click(returnToMap);
  const restored = await screen.findByLabelText("지도 영역");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { focus: "tower" } });
  expect(tilePositions(restored)).toEqual(moved);
  router.dispose();
});

function mockMapFrames() {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.spyOn(performance, "now").mockReturnValue(1000);
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  return (time: number) => {
    const queued = [...frames.values()];
    frames.clear();
    act(() => queued.forEach(frame => frame(time)));
  };
}

it.each([
  { closeEarly: false },
  { closeEarly: true },
])("목록과 중앙 이동이 동시에 시작된다 (이동 중 닫기: $closeEarly)", async ({ closeEarly }) => {
  const draw = mockMapFrames();
  const router = visit(paths.discover, { area: "gangnam" });
  try {
    const map = await screen.findByLabelText("지도 영역");
    // 그리는 순서와 상관없이, 목록에 가려지지 않는 가장 위쪽 무리를 고른다.
    const marker = (await within(map).findAllByRole("button", { name: "숨은 명소 · 잠김" }))
      .filter(pin => pin.getAttribute("aria-description"))
      .sort((a, b) => parseFloat(a.style.top) - parseFloat(b.style.top))[0];
    const x = () => parseFloat(marker.style.left);
    const y = () => parseFloat(marker.style.top);
    const start = { x: x(), y: y() };
    const level = tileZoom(map);
    fireEvent.click(marker);
    const list = screen.getByRole("dialog");
    expect(x()).toBeCloseTo(start.x);
    expect(y()).toBeCloseTo(start.y);

    draw(1260);
    expect(screen.getByRole("dialog")).toBe(list);
    const camera = mapCamera(level, viewport);
    const ground = camera.ground({ x: start.x - viewport.width / 2, y: start.y - viewport.height / 2 });
    const middle = camera.screen(ground.x / 2, ground.y / 2);
    expect(x()).toBeCloseTo(middle.left);
    expect(y()).toBeCloseTo(middle.top);
    expect(tileZoom(map)).toBe(level);

    if (closeEarly) fireEvent.click(within(list).getByRole("button", { name: "닫기" }));
    draw(1520);
    expect(screen.queryByRole("dialog")).toBe(closeEarly ? null : list);
    expect(x()).toBeCloseTo(viewport.width / 2);
    expect(y()).toBeCloseTo(viewport.height / 2);
    expect(tileZoom(map)).toBe(level);
  } finally {
    router.dispose();
    vi.restoreAllMocks();
  }
});

it("방향키 이동을 프레임 사이에서 보간하고 정해진 위치에 멈춘다", async () => {
  const draw = mockMapFrames();
  const router = visit(paths.discover, { focus: "tower" });
  const map = await screen.findByLabelText("지도 영역");
  const left = () => parseFloat(within(map).getByRole("button", { name: "N서울타워" }).style.left);
  expect(left()).toBe(215);
  fireEvent.keyDown(map, { key: "ArrowRight" });
  expect(left()).toBe(215);
  draw(1060);
  expect(left()).toBeLessThan(215);
  expect(left()).toBeGreaterThan(135);
  draw(1300);
  expect(left()).toBe(135);
  router.dispose();
  vi.restoreAllMocks();
});

it("픽셀 단위 터치패드 스크롤은 가로 입력이 섞여도 지도 중심에서 확대·축소한다", async () => {
  const router = visit(paths.discover, { focus: "tower" });
  const map = await screen.findByLabelText("지도 영역");
  const pin = () => within(map).getByRole("button", { name: "N서울타워" });
  const layer = () => map.querySelector<HTMLElement>(".osm-tile-layer")?.style.transform ?? "";
  const scale = () => Number(layer().match(/scale\(([^)]+)\)/)?.[1]);
  expect(fireEvent.wheel(map, { deltaX: 18, deltaY: -10 })).toBe(false);
  expect(scale()).toBeCloseTo(2 ** .1);
  expect(parseFloat(pin().style.left)).toBeCloseTo(215);
  expect(parseFloat(pin().style.top)).toBeCloseTo(408);
  fireEvent.wheel(map, { deltaX: 18, deltaY: 20 });
  expect(scale()).toBeCloseTo(2 ** -.1);
  expect(parseFloat(pin().style.top)).toBeCloseTo(408);
  router.dispose();
});

it("발견 지도에서 여행지를 누르면 현재 위치에서 출발해 점차 여행지를 화면 중심에 놓는다", async () => {
  const draw = mockMapFrames();
  const router = visit(paths.discover, { mapArea: "namsan" });
  const map = within(await screen.findByLabelText("지도 영역"));
  const pin = () => map.getByRole("button", { name: "남산케이블카" });
  const left = () => parseFloat(pin().style.left);
  const before = left();
  expect(before).toBeLessThan(215);
  fireEvent.click(pin());
  await screen.findByLabelText("장소 요약");
  expect(left()).toBeCloseTo(before);
  draw(1260);
  expect(left()).toBeGreaterThan(before);
  expect(left()).toBeLessThan(215);
  draw(1520);
  expect(left()).toBeCloseTo(215);
  expect(parseFloat(pin().style.top)).toBeCloseTo(408);
  router.dispose();
  vi.restoreAllMocks();
});
