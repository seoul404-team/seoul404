// @vitest-environment jsdom
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { mockLocation } from "../../../../tests/mockLocation";
import { towerView } from "../data/publicPoints";
import { LocationPrompt } from "./LocationPrompt";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function promptOnMap() {
  const props = { close: vi.fn(), onFailure: vi.fn(), locate: vi.fn(), locateOnce: vi.fn() };
  const get = mockLocation();
  render(<StrictMode><LocationPrompt follow preview={towerView} {...props} /></StrictMode>);
  return { ...props, get };
}

it("허용 안 함과 설정 안내는 위치를 요청하지 않고 곧바로 지도로 돌아갈 수 있다", () => {
  const { get, onFailure, close } = promptOnMap();
  expect(screen.getByText("위치 표시 예시")).toBeTruthy();
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "허용 안 함" }));
  expect(onFailure).toHaveBeenCalledOnce();
  expect(screen.getByRole("dialog", { name: "위치가 꺼져 있어요" })).toBeTruthy();
  fireEvent.click(screen.getByText("설정 안내 열기"));
  expect(screen.getByText(/기기의 위치 서비스/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "지도에서 직접 보기" }));
  expect(close).toHaveBeenCalledOnce();
  expect(get).not.toHaveBeenCalled();
});

it("한 번 허용 후 위치를 못 찾으면 다시 찾기도 한 번만 확인한다", () => {
  const { get, locateOnce, locate } = promptOnMap();
  get.mockImplementationOnce((_, fail) => fail?.({ code: 2 } as GeolocationPositionError));
  fireEvent.click(screen.getByText("한 번 허용"));
  expect(screen.getByRole("dialog", { name: "위치를 못 찾고 있어요" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "지도에서 직접 보기" })).toBeTruthy();
  fireEvent.click(screen.getByText("다시 찾기"));
  expect(get).toHaveBeenCalledTimes(2);
  expect(locateOnce).toHaveBeenCalledOnce();
  expect(locate).not.toHaveBeenCalled();
});

it("설정 안내에서 권한을 다시 선택할 때도 명시적으로 동의해야만 추적한다", () => {
  const { get, locateOnce, locate } = promptOnMap();
  fireEvent.click(screen.getByText("허용 안 함"));
  fireEvent.click(screen.getByText("설정 안내 열기"));
  fireEvent.click(screen.getByText("권한 다시 선택하기"));
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("앱을 사용하는 동안 허용"));
  expect(get).toHaveBeenCalledOnce();
  expect(locate).toHaveBeenCalledOnce();
  expect(locateOnce).not.toHaveBeenCalled();
});

it("다른 지도의 안내 생략 설정으로 발견의 동의를 대신하지 않는다", () => {
  const read = mockLocation();
  render(<LocationPrompt locate={vi.fn()} close={vi.fn()} />);
  fireEvent.click(screen.getByText("다음부터 안내 생략하고 확인"));
  expect(read).toHaveBeenCalledOnce();
  cleanup();
  const { get } = promptOnMap();
  expect(screen.getByRole("button", { name: "한 번 허용" })).toBeTruthy();
  expect(get).not.toHaveBeenCalled();
});
