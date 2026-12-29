// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";
import {
  accuracyRadius, maxZoom, minZoomFor, move, project, screenPoint, seoul,
  validCoordinates, viewport, visibleTiles, zoomAt,
} from "../src/features/discover/model/streetMap";
import { mockLocation, position } from "./mockLocation";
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
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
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

it("실제 지도에서도 서울 밖 위치는 표시하지 않고 안내한 뒤 강남을 보여 준다", async () => {
  mockLocation().mockImplementationOnce(success =>
    success({ coords: { latitude: 35.1796, longitude: 129.0756, accuracy: 10 } } as GeolocationPosition));
  const router = visit(paths.streetMap);
  fireEvent.click(await screen.findByLabelText("내 위치"));
  fireEvent.click(await screen.findByText(/^(한 번 확인|이번만 확인|한 번만 확인|한 번 허용)$/));
  expect(await screen.findByText("서울 외 지역입니다")).toBeTruthy();
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  const { districtView, publicPoints } = await import("../src/features/discover/data/discoveryPoints");
  const tiles = Array.from(document.querySelectorAll<HTMLCanvasElement>("canvas.osm-tile"), tile => tile.dataset.tile);
  expect(tiles).toEqual(visibleTiles(districtView("gangnam", publicPoints)).map(tile => tile.id));
  router.dispose();
});

it("축소 배율의 묶음은 확대 없이 목록을 열고 선택한 장소의 요약을 표시한다", async () => {
  const get = mockLocation();
  const router = visit(paths.discover);
  expect(document.querySelector("canvas.osm-tile[data-tile]")).toBeTruthy();
  expect(screen.queryByRole("link", { name: /OpenMapTiles|OpenStreetMap/ })).toBeNull();
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  fireEvent.click(await screen.findByRole("button", { name: "실제 지도" }));
  const map = await screen.findByLabelText("OpenStreetMap 지도 영역");
  fireEvent.click(screen.getByLabelText("축소"));
  const pose = () => map.querySelector(".osm-tile-layer")?.getAttribute("style");
  const before = tileZoom(map);
  const marker = await within(map).findByRole("button", { name: "N서울타워" });
  expect(marker.dataset.active).toBe("false");
  expect(marker.dataset.saved).toBe("false");
  expect(marker.getAttribute("aria-description")).toContain("세운상가");
  fireEvent.click(marker);
  const list = within(await screen.findByRole("dialog", { name: "주변 장소" }));
  expect(tileZoom(map)).toBe(before);
  expect(parseFloat(marker.style.left)).toBeCloseTo(215);
  expect(parseFloat(marker.style.top)).toBeCloseTo(408);
  const centered = pose();
  expect(router.state.location.pathname).toBe(paths.streetMap);
  fireEvent.click(list.getByRole("button", { name: /세운상가/ }));
  const summary = within(await screen.findByLabelText("장소 요약"));
  expect(summary.getByRole("button", { name: "세운상가" })).toBeTruthy();
  expect(summary.queryByRole("link", { name: /상세 보기/ })).toBeNull();
  expect(pose()).toBe(centered);
  expect(get).not.toHaveBeenCalled();
  router.dispose();
});

it.each([
  { path: paths.discover, label: "지도 영역" },
  { path: paths.streetMap, label: "OpenStreetMap 지도 영역" },
])("$label — 마우스 휠과 터치패드 핀치는 같은 배율과 위치로 이동한다", async ({ path, label }) => {
  const router = visit(path);
  const map = await screen.findByLabelText(label);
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

it("Safari의 핀치로도 브라우저 대신 실제 지도가 확대·축소된다", async () => {
  const router = visit(paths.streetMap);
  const map = await screen.findByLabelText("OpenStreetMap 지도 영역");
  function gesture(type: string, scale = 1) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "scale", { value: scale });
    return fireEvent(map, event);
  }

  expect(tileZoom(map)).toBe(12);
  expect(gesture("gesturestart")).toBe(false);
  expect(gesture("gesturechange", 1.1)).toBe(false);
  expect(tileZoom(map)).toBe(12);
  expect(gesture("gesturechange", 1.3)).toBe(false);
  expect(tileZoom(map)).toBe(13);
  expect(gesture("gesturechange", 0.98)).toBe(false);
  expect(tileZoom(map)).toBe(12);
  expect(gesture("gestureend")).toBe(false);
  router.dispose();
});

it.each(["브라우저 뒤로", "지도에서 보기"])("상세에서 %s로 돌아오면 같은 실제 지도 중심과 배율을 복원한다", async method => {
  const router = visit(paths.streetMap);
  const map = screen.getByLabelText("OpenStreetMap 지도 영역");
  fireEvent.keyDown(map, { key: "+" });
  fireEvent.keyDown(map, { key: "ArrowRight" });
  expect(tileZoom(map)).toBe(13);
  fireEvent.click(await within(map).findByRole("button", { name: "N서울타워" }));
  const list = screen.queryByRole("dialog", { name: "주변 장소" });
  if (list) fireEvent.click(within(list).getByRole("button", { name: /^N서울타워/ }));
  const summary = within(await screen.findByLabelText("장소 요약"));
  expect(router.state.location.pathname).toBe(paths.streetMap);
  fireEvent.click(summary.getByRole("button", { name: "N서울타워" }));
  expect(router.state.location.pathname).toBe(paths.streetMap);
  const centered = tilePositions(map);
  fireEvent.click(await screen.findByRole("link", { name: "N서울타워 상세 보기" }));
  const returnToMap = await screen.findByRole("link", { name: "지도에서 보기" });
  if (method === "브라우저 뒤로") await act(() => router.navigate(-1));
  else fireEvent.click(returnToMap);
  const restored = await screen.findByLabelText("OpenStreetMap 지도 영역");
  expect(router.state.location.pathname).toBe(paths.streetMap);
  expect(tilePositions(restored)).toEqual(centered);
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
  { path: paths.discover, label: "지도 영역", name: "숨은 명소 · 잠김", closeEarly: false },
  { path: paths.discover, label: "지도 영역", name: "숨은 명소 · 잠김", closeEarly: true },
  { path: paths.streetMap, label: "OpenStreetMap 지도 영역", name: "N서울타워", closeEarly: false },
])("$label — 목록과 중앙 이동이 동시에 시작된다 (이동 중 닫기: $closeEarly)", async ({ path, label, name, closeEarly }) => {
  const draw = mockMapFrames();
  const router = visit(path);
  try {
    const map = await screen.findByLabelText(label);
    const marker = (await within(map).findAllByRole("button", { name }))[0];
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
  const router = visit(href.streetPlace("tower"));
  const map = await screen.findByLabelText("OpenStreetMap 지도 영역");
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
  const router = visit(href.streetPlace("tower"));
  const map = await screen.findByLabelText("OpenStreetMap 지도 영역");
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

it.each([...landmarks.keys()])("%s 안내 지도에서 같은 장소의 실제 지도와 뒤로 이동한다", async (id) => {
  const router = visit(href.placeMap(id));
  const real = screen.getByRole("link", { name: "실제 지도" });
  expect(real.getAttribute("href")).toBe(href.streetPlace(id));
  fireEvent.click(real);
  const map = await screen.findByLabelText("OpenStreetMap 지도 영역");
  const marker = await within(map).findByRole("button", { name: new RegExp("^" + screen.getByRole("heading").textContent) });
  expect(marker.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByLabelText("뒤로"));
  await screen.findByLabelText("서울 발견 지도");
  expect(router.state.location.pathname).toBe(href.placeMap(id));
  router.dispose();
});

it("좌표가 없는 공개 장소는 서울 중심으로 열고 위치 미등록을 알린다", async () => {
  const router = visit(href.placeMap("mangwon-22"));
  const actual = screen.getByRole("link", { name: "실제 지도" });
  expect(actual.getAttribute("href")).toBe(href.streetPlace("mangwon-22"));
  fireEvent.click(actual);
  expect(await screen.findByText(/좌표가 없어/)).toBeTruthy();
  expect(within(screen.getByLabelText("OpenStreetMap 지도 영역")).queryByText("난지 잔디광장")).toBeNull();
  router.dispose();
});

it("확인된 같은 건물의 장소를 임의로 분산하지 않고 각각 선택한다", async () => {
  const point = { lat: 37.5564173, lng: 126.9048539 };
  fetchPoints.mockResolvedValueOnce(new Map([["mangwon-05", point], ["mangwon-18", point]]));
  const router = visit(href.streetPlace("mangwon-18"));
  const group = await screen.findByRole("button", { name: "당도" });
  expect(group.style.left).toBe("215px");
  expect(group.getAttribute("aria-description")).toContain("수바코2");
  fireEvent.click(group);
  const dialog = screen.getByRole("dialog", { name: "주변 장소" });
  expect(within(dialog).getByRole("button", { name: /^수바코2/ })).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: /^당도/ }));
  expect(within(await screen.findByLabelText("장소 요약")).getByRole("button", { name: "당도" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "당도", pressed: true }));
  const nextList = screen.getByRole("dialog", { name: "주변 장소" });
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  fireEvent.click(nextList);
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(router.state.location.pathname).toBe(href.streetPlace("mangwon-18"));
  router.dispose();
});

it("조회 실패 시 좌표 미등록과 구분하고 재시도 후 해당 장소를 중심에 둔다", async () => {
  fetchPoints.mockRejectedValueOnce(new Error("offline"));
  const router = visit(href.streetPlace("tower"));
  fireEvent.click(await screen.findByText("위치 다시 시도"));
  const pin = await screen.findByRole("button", { name: "N서울타워" });
  expect(pin.style.left).toBe("215px");
  expect(pin.style.top).toBe("408px");
  expect(fetchPoints).toHaveBeenCalledTimes(2);
  router.dispose();
});

it("잠긴 장소의 위치를 노출하거나 핀을 빌리지 않는다", () => {
  const router = visit(href.placeMap("ilmi"));
  expect(screen.getByRole("link", { name: "실제 지도" }).getAttribute("href")).toBe(paths.streetMap);
  router.dispose();
  cleanup();
  const direct = visit(href.streetPlace("ilmi"));
  expect(screen.queryByLabelText("OpenStreetMap 지도 영역")).toBeNull();
  expect(screen.queryByText("일미집")).toBeNull();
  expect(fetchPoints).not.toHaveBeenCalled();
  direct.dispose();
});

it("내 위치를 표시하고 이동할 때에도 좌표를 라우터에 저장하지 않으며 앞으로 가기에서 다시 요청하지 않는다", async () => {
  const get = mockLocation();
  const router = visit(paths.discover);
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  fireEvent.click(await screen.findByRole("button", { name: "실제 지도" }));
  fireEvent.click(await screen.findByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("다음부터 안내 생략하고 확인"));
  const pin = await screen.findByLabelText("포포 · 내 위치");
  expect(pin.style.left).toBe("215px");
  expect(screen.getByText(/약 22m/)).toBeTruthy();
  const context = within(screen.getByRole("group", { name: "지도 위치 정보" }));
  expect(context.getByText("마지막 확인")).toBeTruthy();
  fireEvent.keyDown(screen.getByLabelText("OpenStreetMap 지도 영역"), { key: "ArrowRight" });
  expect(pin.style.left).toBe("135px");
  for (let step = 0; step < 3; step++) {
    fireEvent.keyDown(screen.getByLabelText("OpenStreetMap 지도 영역"), { key: "ArrowRight" });
  }
  expect(context.getByText("화면 밖")).toBeTruthy();
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  for (const value of [position.coords.latitude, position.coords.longitude]) {
    expect(JSON.stringify(router.state.location)).not.toContain(String(value));
    expect(JSON.stringify(localStorage)).not.toContain(String(value));
  }
  await act(() => router.navigate(-1));
  await act(() => router.navigate(1));
  expect(get).toHaveBeenCalledOnce();
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  router.dispose();
});

it("지도 타일 오류는 수동 재시도할 수 있고 기기 위치 권한 거절 후에도 탐색한다", async () => {
  mockLocation().mockImplementationOnce((_, error) => error?.({ code: 1 } as GeolocationPositionError));
  vi.mocked(drawMapTile).mockRejectedValueOnce(new Error("offline"));
  const router = visit(paths.streetMap);
  const retry = await screen.findByRole("button", { name: "다시 시도" });
  const [tile] = vi.mocked(drawMapTile).mock.calls[0];
  expect(tile.isConnected).toBe(false);
  expect(document.querySelector(".osm-tile-layer img")).toBeNull();
  vi.mocked(drawMapTile).mockResolvedValueOnce(undefined);
  await act(async () => { fireEvent.click(retry); });
  expect(document.querySelector<HTMLCanvasElement>("canvas.osm-tile")?.dataset.tile).toBe(tile.dataset.tile);
  expect(screen.queryByText("지도 일부를 불러오지 못했어요")).toBeNull();
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(screen.getByText("이번만 확인"));
  fireEvent.click(await screen.findByText("지도에서 직접 보기"));
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(screen.getByLabelText("확대")).toBeTruthy();
  router.dispose();
});

it("짧은 지도에서도 두 손가락 확대와 한 손가락 이동이 이어진다", async () => {
  const router = visit(paths.streetMap);
  const map = screen.getByLabelText("OpenStreetMap 지도 영역");
  // 합성 터치 이벤트는 jsdom의 활성 포인터 목록에 등록되지 않는다.
  vi.spyOn(map, "setPointerCapture").mockImplementation(() => {});
  vi.spyOn(map, "getBoundingClientRect").mockReturnValue(new DOMRect(20, 30, 375, 408));
  Object.defineProperties(map, {
    clientWidth: { value: 375 },
    clientHeight: { value: 408 },
  });
  fireEvent(window, new Event("resize"));
  const tower = screenPoint(seoul, landmarks.get("tower")!, { width: 375, height: 408 });
  const first = { button: 0, pointerId: 1, clientX: tower.left + 20 - 25, clientY: tower.top + 30 };
  const second = { ...first, pointerId: 2, clientX: first.clientX + 50 };
  fireEvent.pointerDown(map, first);
  fireEvent.pointerDown(map, second);
  fireEvent.pointerMove(map, { ...second, clientX: second.clientX + 40 });
  expect(tileZoom(map)).toBe(13);
  fireEvent.pointerUp(map, second);
  const pin = await within(map).findByRole("button", { name: "N서울타워" });
  const left = parseFloat(pin.style.left);
  const camera = mapCamera(13, { width: 375, height: 408 });
  const point = camera.ground({ x: left - 187.5, y: parseFloat(pin.style.top) - 204 });
  const from = camera.ground({ x: first.clientX - 20 - 187.5, y: first.clientY - 30 - 204 });
  const to = camera.ground({ x: first.clientX + 10 - 20 - 187.5, y: first.clientY - 30 - 204 });
  const expected = camera.screen(point.x + to.x - from.x, point.y + to.y - from.y);
  fireEvent.pointerMove(map, { ...first, clientX: first.clientX + 10 });
  expect(parseFloat(pin.style.left)).toBeCloseTo(expected.left);
  fireEvent.pointerCancel(map, first);
  fireEvent.pointerMove(map, { ...first, clientX: first.clientX + 20 });
  expect(parseFloat(pin.style.left)).toBeCloseTo(expected.left);
  router.dispose();
});

it("뷰포트가 회전해도 같은 중심과 배율로 타일과 핀을 다시 배치한다", async () => {
  let resize: (() => void) | undefined;
  vi.stubGlobal("ResizeObserver", class {
    constructor(measure: () => void) { resize = measure; }
    observe() {}
    disconnect() {}
  });
  const router = visit(paths.streetMap);
  const map = screen.getByLabelText("OpenStreetMap 지도 영역");
  const pin = await within(map).findByRole("button", { name: "N서울타워" });
  const tower = landmarks.get("tower")!;
  let size = { width: 390, height: 844 };
  Object.defineProperties(map, {
    clientWidth: { get: () => size.width },
    clientHeight: { get: () => size.height },
  });

  for (const viewport of [size, { width: 430, height: 390 }]) {
    size = viewport;
    act(() => resize?.());
    const expected = screenPoint(seoul, tower, size);
    expect(parseFloat(pin.style.left)).toBeCloseTo(expected.left);
    expect(parseFloat(pin.style.top)).toBeCloseTo(expected.top);
    expect(Array.from(map.querySelectorAll<HTMLCanvasElement>("canvas.osm-tile"), tile => tile.dataset.tile))
      .toEqual(visibleTiles(seoul, size).map(tile => tile.id));
  }
  router.dispose();
});
