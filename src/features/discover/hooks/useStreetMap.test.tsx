// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { move, project, screenPoint, viewport } from "../model/streetMap";
import { useStreetMap } from "./useStreetMap";
import { mapCamera } from "../model/mapCamera";

const landmark = { lat: 37.5, lng: 127 };
const anchor = { x: 180, y: 160 };

function MapProbe() {
  const ground = mapCamera(15, viewport).ground(anchor);
  const initial = move(project(landmark, 15), -ground.x, -ground.y);
  const { controls, view, size } = useStreetMap(initial);
  const point = screenPoint(view, landmark, size);
  return <div {...controls} data-testid="map" data-zoom={view.zoom}>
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
