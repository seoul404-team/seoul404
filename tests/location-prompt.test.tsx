// @vitest-environment jsdom
import sharp from "sharp";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mockLocation, position } from "./mockLocation";

const key = "seoul404:local-v8:1";
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openPrompt() {
  const { LocationPrompt } = await import("../src/features/discover/ui/LocationPrompt");
  const close = vi.fn();
  const locate = vi.fn();
  render(<StrictMode><LocationPrompt close={close} locate={locate} /></StrictMode>);
  return { close, locate };
}

it("요청 전에는 위치를 읽지 않고 한 번 확인한 좌표를 저장하지 않는다", async () => {
  const get = mockLocation();
  const { locate } = await openPrompt();
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("이번만 확인"));
  expect(get).toHaveBeenCalledTimes(1);
  expect(get.mock.calls[0][2]).toMatchObject({ enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
  expect(locate).toHaveBeenCalledWith({ lat: 37.522321, lng: 126.971321, accuracy: 22 });
  expect(JSON.parse(localStorage.getItem(key)!).location).toBe(false);
  expect(JSON.stringify(localStorage)).not.toContain("37.522321");
});

it("안내 생략 선택은 성공한 경우에만 저장하고 다음 내 위치 요청은 한 번만 처리한다", async () => {
  const get = mockLocation();
  const { locate } = await openPrompt();
  fireEvent.click(screen.getByText("다음부터 안내 생략하고 확인"));
  expect(locate).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem(key)!).location).toBe(true);
  cleanup();
  const next = await openPrompt();
  expect(next.locate).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledTimes(2);
});

it.each([
  [1, "위치 접근이 차단됐어요"],
  [2, "위치를 못 찾고 있어요"],
  [3, "위치 확인 시간이 초과됐어요"],
] as const)("위치 오류 %i를 구분한 뒤 다시 요청한다", async (code, message) => {
  const get = mockLocation();
  get.mockImplementationOnce((_, fail) => fail?.({ code } as GeolocationPositionError));
  const { locate } = await openPrompt();
  fireEvent.click(screen.getByText("다음부터 안내 생략하고 확인"));
  expect(screen.getByRole("dialog", { name: message })).toBeTruthy();
  expect(locate).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem(key)!).location).toBe(false);
  fireEvent.click(screen.getByText("다시 찾기"));
  expect(locate).toHaveBeenCalledTimes(1);
});

it("보안 연결과 기기 지원 여부를 안내하고 지도 이용을 막지 않는다", async () => {
  vi.stubGlobal("isSecureContext", false);
  const get = mockLocation();
  const { close } = await openPrompt();
  fireEvent.click(screen.getByText("이번만 확인"));
  expect(screen.getByText("보안 연결이 필요해요")).toBeTruthy();
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("지도에서 직접 보기"));
  expect(close).toHaveBeenCalledOnce();
  cleanup();
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("navigator", {});
  await openPrompt();
  fireEvent.click(screen.getByText("이번만 확인"));
  expect(screen.getByText("위치 기능을 사용할 수 없어요")).toBeTruthy();
});

it("취소한 요청의 늦은 응답으로 화면과 설정을 바꾸지 않는다", async () => {
  const get = mockLocation().mockImplementationOnce(() => {});
  const { locate, close } = await openPrompt();
  fireEvent.click(screen.getByText("다음부터 안내 생략하고 확인"));
  fireEvent.click(screen.getByText("취소"));
  expect(close).toHaveBeenCalledOnce();
  cleanup();
  get.mock.calls[0][0](position);
  expect(locate).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem(key)!).location).toBe(false);
});

it("안내와 권한 거절 모두 투명한 포포를 추가 요청 없이 표시한다", async () => {
  mockLocation().mockImplementationOnce((_, fail) => fail?.({ code: 1 } as GeolocationPositionError));
  await openPrompt();
  async function checkPopo() {
    const src = screen.getByRole("dialog").querySelector("img")!.src;
    expect(src).toMatch(/^data:image\/webp;base64,/);
    const data = Uint8Array.from(atob(src.split(",")[1]), c => c.charCodeAt(0));
    const { data: rgba, info } = await sharp(data).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    for (const offset of [0, width - 1, width * (height - 1), width * height - 1]) {
      expect(rgba[offset * 4 + 3]).toBe(0);
    }
    return src;
  }
  const initial = await checkPopo();
  fireEvent.click(screen.getByText("이번만 확인"));
  expect(await checkPopo()).not.toBe(initial);
});
