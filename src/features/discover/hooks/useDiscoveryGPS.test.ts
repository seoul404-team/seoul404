// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useDiscoveryGPS } from "./useDiscoveryGPS";

const initial = { lat: 37.498, lng: 127.028, accuracy: 12 };
const position = (latitude: number) => ({ coords: { latitude, longitude: 127.03, accuracy: 8 } });

function setup() {
  const watchPosition = vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(1);
  const clearWatch = vi.fn();
  const permission = Object.assign(new EventTarget(), { state: "granted" });
  const query = vi.fn().mockResolvedValue(permission);
  vi.stubGlobal("navigator", { geolocation: { watchPosition, clearWatch }, permissions: { query } });
  return { ...renderHook(useDiscoveryGPS), watchPosition, clearWatch, permission, query };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("동의한 첫 위치부터 추적하고 유효한 최근 8개 위치만 남긴다", () => {
  const { result, watchPosition, query } = setup();
  expect(watchPosition).not.toHaveBeenCalled();
  expect(query).not.toHaveBeenCalled();
  act(() => result.current.start(initial));
  expect(result.current).toMatchObject({ fix: initial, following: true, issue: false });
  const [move] = watchPosition.mock.calls[0];
  act(() => {
    for (let i = 0; i < 9; i++) move(position(37 + i / 100));
    move(position(NaN));
    move(position(91));
    move({ coords: { latitude: 37.5, longitude: 127, accuracy: -1 } });
  });
  expect(result.current.trail).toHaveLength(8);
  expect(result.current.trail[0].lat).toBe(37.01);
  expect(result.current.fix).toEqual({ lat: 37.08, lng: 127.03, accuracy: 8 });
});

it("수동 이동 시 추적을 중지하고 다시 시작한 후 이전 콜백을 무시한다", () => {
  const { result, watchPosition, clearWatch, unmount } = setup();
  act(() => result.current.start(initial));
  const [move, fail] = watchPosition.mock.calls[0];
  act(() => result.current.stop());
  expect(clearWatch).toHaveBeenCalledWith(0);
  expect(result.current).toMatchObject({ fix: initial, following: false });
  act(() => result.current.start(initial));
  act(() => { move(position(38)); fail(); });
  expect(result.current).toMatchObject({ fix: initial, following: true, issue: false });
  unmount();
  expect(clearWatch).toHaveBeenLastCalledWith(1);
});

it("권한 회수와 추적 오류는 위치와 경로를 지우고 직접 끄면 오류도 지운다", async () => {
  const { result, watchPosition, clearWatch, permission } = setup();
  await act(async () => result.current.start(initial));
  act(() => watchPosition.mock.calls[0][0](position(37.51)));
  permission.state = "denied";
  act(() => { permission.dispatchEvent(new Event("change")); });
  expect(result.current).toMatchObject({ following: false, trail: [], issue: true });
  expect(result.current.fix).toBeUndefined();
  expect(clearWatch).toHaveBeenCalledWith(0);
  permission.state = "granted";
  act(() => result.current.start(initial));
  act(() => watchPosition.mock.calls[1][1]());
  expect(result.current.fix).toBeUndefined();
  expect(result.current.issue).toBe(true);
  act(() => result.current.reset());
  expect(result.current.issue).toBe(false);
});

it("잘못된 초기 좌표로는 추적하지 않고 직접 끈 뒤 도착한 위치를 무시한다", () => {
  const { result, watchPosition, clearWatch } = setup();
  act(() => result.current.start({ ...initial, lng: 181 }));
  expect(watchPosition).not.toHaveBeenCalled();
  expect(result.current.issue).toBe(true);
  act(() => result.current.start(initial));
  act(() => result.current.reset());
  act(() => watchPosition.mock.calls[0][0](position(38)));
  expect(clearWatch).toHaveBeenCalledWith(0);
  expect(result.current.fix).toBeUndefined();
  expect(result.current).toMatchObject({ following: false, trail: [], issue: false });
});
