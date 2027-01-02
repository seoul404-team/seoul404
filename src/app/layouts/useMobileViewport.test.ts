// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useMobileViewport } from "./useMobileViewport";

const height = () => document.documentElement.style.getPropertyValue("--visible-height");

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup() {
  vi.useFakeTimers();
  const mobile = { matches: true };
  const viewport = Object.assign(new EventTarget(), { height: 792, scale: 1 });
  vi.stubGlobal("matchMedia", () => mobile);
  vi.stubGlobal("visualViewport", viewport);
  const { unmount } = renderHook(useMobileViewport);
  return { mobile, viewport, unmount };
}

it("주소창 전환, 탭 복귀 및 뒤로 가기 후 최신 표시 높이를 사용한다", () => {
  const { viewport } = setup();
  expect(height()).toBe("792px");
  viewport.height = 852;
  viewport.dispatchEvent(new Event("resize"));
  vi.advanceTimersToNextFrame();
  expect(height()).toBe("852px");
  viewport.height = 720;
  document.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersToNextFrame();
  expect(height()).toBe("720px");
  viewport.height = 810;
  window.dispatchEvent(new Event("pageshow"));
  vi.advanceTimersToNextFrame();
  expect(height()).toBe("810px");
});

it("확대 및 일시적인 0 높이를 무시하고 PC로 전환하면 보정을 해제한다", () => {
  const { viewport, mobile } = setup();
  viewport.scale = 2;
  viewport.height = 396;
  viewport.dispatchEvent(new Event("resize"));
  vi.advanceTimersToNextFrame();
  expect(height()).toBe("792px");
  viewport.scale = 1;
  viewport.height = 0;
  window.dispatchEvent(new Event("resize"));
  vi.advanceTimersToNextFrame();
  expect(height()).toBe("792px");
  mobile.matches = false;
  window.dispatchEvent(new Event("resize"));
  vi.advanceTimersToNextFrame();
  expect(height()).toBe("");
});

it("화면을 떠나면 예약된 측정과 리스너가 높이를 다시 설정하지 않는다", () => {
  const { viewport, unmount } = setup();
  viewport.dispatchEvent(new Event("resize"));
  unmount();
  window.dispatchEvent(new Event("resize"));
  vi.advanceTimersToNextFrame();
  expect(height()).toBe("");
});
