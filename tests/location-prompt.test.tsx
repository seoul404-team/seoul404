// @vitest-environment jsdom
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { paths } from "../src/shared/navigation/paths";

const key = "seoul404:local-v8:1";
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function openPrompt() {
  const { LocationPrompt } = await import("../src/features/discover/ui/LocationPrompt");
  const { Position } = await import("../src/features/my/pages/Position");
  const close = vi.fn();
  const locate = vi.fn();
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[paths.discover]}>
        <Routes>
          <Route path={paths.discover} element={<LocationPrompt close={close} locate={locate} />} />
          <Route path={paths.location} element={<Position />} />
        </Routes>
      </MemoryRouter>
    </StrictMode>,
  );
  return { close, locate };
}

it("처음에는 권한을 묻고 한 번 허용해도 MY 설정은 켜지지 않는다", async () => {
  const { locate } = await openPrompt();
  expect(screen.getByRole("dialog", { name: /사용자의 위치/ })).toBeTruthy();
  fireEvent.click(screen.getByText("한 번 허용"));
  expect(locate).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem(key)!).location).toBe(false);
  cleanup();
  await openPrompt();
  expect(screen.getByText("한 번 허용")).toBeTruthy();
});

it("앱 사용 중 허용은 MY에 저장하고 다음 요청에서는 즉시 지도 중심을 옮긴다", async () => {
  const { locate } = await openPrompt();
  fireEvent.click(screen.getByText("앱을 사용하는 동안 허용"));
  expect(locate).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem(key)!).location).toBe(true);
  cleanup();
  const next = await openPrompt();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(next.locate).toHaveBeenCalledTimes(1);
});

it("허용 안 함을 누른 뒤 위치 꺼짐 안내에서 MY 위치를 연다", async () => {
  const { locate, close } = await openPrompt();
  fireEvent.click(screen.getByText("허용 안 함"));
  expect(screen.getByRole("dialog", { name: "위치가 꺼져 있어요" })).toBeTruthy();
  fireEvent.click(screen.getByText("설정 열기"));
  expect((await screen.findByRole("switch", { name: "위치" })).getAttribute("aria-checked")).toBe(
    "false",
  );
  expect(close).toHaveBeenCalledTimes(1);
  expect(locate).not.toHaveBeenCalled();
});

it("모의 위치를 못 찾으면 연결 회복 후 다시 찾을 수 있다", async () => {
  const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const { locate } = await openPrompt();
  fireEvent.click(screen.getByText("한 번 허용"));
  expect(screen.getByRole("dialog", { name: "위치를 못 찾고 있어요" })).toBeTruthy();
  expect(locate).not.toHaveBeenCalled();
  online.mockReturnValue(true);
  fireEvent.click(screen.getByText("다시 찾기"));
  expect(locate).toHaveBeenCalledTimes(1);
});

it("MY 위치가 켜져 있어도 찾기에 실패하면 지도를 직접 볼 수 있다", async () => {
  localStorage.setItem(key, JSON.stringify({ location: true }));
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  const { locate, close } = await openPrompt();
  fireEvent.click(screen.getByText("지도에서 직접 보기"));
  expect(close).toHaveBeenCalledTimes(1);
  expect(locate).not.toHaveBeenCalled();
  expect(JSON.parse(localStorage.getItem(key)!).location).toBe(true);
});
