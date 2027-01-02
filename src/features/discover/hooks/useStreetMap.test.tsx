// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { move, project, screenPoint, seoul, viewport, visibleTiles, type View } from "../model/streetMap";
import { useStreetMap } from "./useStreetMap";
import { mapCamera } from "../model/mapCamera";

const landmark = { lat: 37.5, lng: 127 };
const anchor = { x: 180, y: 160 };

function MapProbe({ start }: { start?: View }) {
  const ground = mapCamera(15, viewport).ground(anchor);
  const initial = move(project(landmark, 15), -ground.x, -ground.y);
  const { controls, view, size } = useStreetMap(start ?? initial);
  const point = screenPoint(view, landmark, size);
  return <div {...controls} data-testid="map" data-zoom={view.zoom} data-tiles={visibleTiles(view, size).map(tile => tile.id).join()}>
    <span data-testid="point" style={{ left: point.left, top: point.top }} />
  </div>;
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each([[1, -100], [1, 100], [0.5, -100], [0.5, 100]])(
  "화면 배율 %f에서 휠 %i 입력을 연속으로 받아도 커서 아래 지점이 모든 프레임에서 고정된다",
  (scale, deltaY) => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.useFakeTimers({ toFake: ["performance", "requestAnimationFrame", "cancelAnimationFrame"] });
    render(<MapProbe />);
    const map = screen.getByTestId("map");
    const point = screen.getByTestId("point");
    Object.defineProperties(map, {
      clientWidth: { value: viewport.width },
      clientHeight: { value: viewport.height },
    });
    map.getBoundingClientRect = () => new DOMRect(10, 20, viewport.width * scale, viewport.height * scale);
    const left = viewport.width / 2 + anchor.x;
    const top = viewport.height / 2 + anchor.y;
    const wheel = () => fireEvent.wheel(map, { deltaY, clientX: 10 + left * scale, clientY: 20 + top * scale });
    wheel();
    for (let frame = 0; frame < 22; frame++) {
      if (frame === 5) wheel();
      act(() => vi.advanceTimersToNextFrame());
      expect(parseFloat(point.style.left)).toBeCloseTo(left, 4);
      expect(parseFloat(point.style.top)).toBeCloseTo(top, 4);
    }
    expect(Number(map.dataset.zoom)).toBe(15 - 2 * Math.sign(deltaY));
  },
);

it("짧은 지도에서도 손가락을 벌린 만큼의 확대와 한 손가락 이동이 이어진다", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const size = { width: 375, height: 408 };
  render(<MapProbe start={seoul} />);
  const map = screen.getByTestId("map");
  const point = screen.getByTestId("point");
  // 합성 터치 이벤트는 jsdom의 활성 포인터 목록에 등록되지 않는다.
  map.setPointerCapture = () => {};
  map.getBoundingClientRect = () => new DOMRect(20, 30, size.width, size.height);
  Object.defineProperties(map, { clientWidth: { value: size.width }, clientHeight: { value: size.height } });
  fireEvent(window, new Event("resize"));
  const start = screenPoint(seoul, landmark, size);
  const first = { button: 0, pointerId: 1, clientX: start.left + 20 - 25, clientY: start.top + 30 };
  const second = { ...first, pointerId: 2, clientX: first.clientX + 50 };
  fireEvent.pointerDown(map, first);
  fireEvent.pointerDown(map, second);
  fireEvent.pointerMove(map, { ...second, clientX: second.clientX + 40 });
  const zoom = Number(map.dataset.zoom);
  expect(zoom).toBeCloseTo(seoul.zoom + Math.log2(90 / 50));
  fireEvent.pointerUp(map, second);
  const camera = mapCamera(zoom, size);
  const ground = camera.ground({ x: parseFloat(point.style.left) - 187.5, y: parseFloat(point.style.top) - 204 });
  const from = camera.ground({ x: first.clientX - 20 - 187.5, y: first.clientY - 30 - 204 });
  const to = camera.ground({ x: first.clientX + 10 - 20 - 187.5, y: first.clientY - 30 - 204 });
  const expected = camera.screen(ground.x + to.x - from.x, ground.y + to.y - from.y);
  fireEvent.pointerMove(map, { ...first, clientX: first.clientX + 10 });
  expect(parseFloat(point.style.left)).toBeCloseTo(expected.left);
  fireEvent.pointerCancel(map, first);
  fireEvent.pointerMove(map, { ...first, clientX: first.clientX + 20 });
  expect(parseFloat(point.style.left)).toBeCloseTo(expected.left);
});

it("화면이 회전해도 같은 중심과 배율로 타일과 핀을 다시 배치한다", () => {
  let resize: (() => void) | undefined;
  vi.stubGlobal("ResizeObserver", class {
    constructor(measure: () => void) { resize = measure; }
    observe() {}
    disconnect() {}
  });
  render(<MapProbe start={seoul} />);
  const map = screen.getByTestId("map");
  const point = screen.getByTestId("point");
  let size = { width: 390, height: 844 };
  Object.defineProperties(map, { clientWidth: { get: () => size.width }, clientHeight: { get: () => size.height } });
  for (const next of [size, { width: 430, height: 390 }]) {
    size = next;
    act(() => resize?.());
    const expected = screenPoint(seoul, landmark, size);
    expect(parseFloat(point.style.left)).toBeCloseTo(expected.left);
    expect(parseFloat(point.style.top)).toBeCloseTo(expected.top);
    expect(map.dataset.tiles).toBe(visibleTiles(seoul, size).map(tile => tile.id).join());
  }
});
