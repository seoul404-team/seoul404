// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete window.placeGallery;
});

async function enter() {
  localStorage.clear();
  vi.resetModules();
  const { onboardingRoutes } = await import("./routes");
  vi.useFakeTimers();
  const router = createMemoryRouter([...onboardingRoutes, { path: "/discover", element: <div>지도</div> }], {
    initialEntries: ["/onboarding"],
  });
  render(<RouterProvider router={router} />);
  return router;
}

it("누르지 않으면 모션 로고를 5.4초 재생하고 다음 화면의 SKIP은 즉시 동작한다", async () => {
  const router = await enter();
  const splash = screen.getByRole("status", { name: "서울404 시작" });
  expect(screen.queryByRole("button")).toBeNull();
  act(() => vi.advanceTimersByTime(5399));
  expect(screen.getByRole("status")).toBe(splash);
  act(() => vi.advanceTimersByTime(1));
  expect(screen.queryByRole("status")).toBeNull();
  fireEvent.click(screen.getByText("SKIP"));
  expect(document.querySelector(".pr-film")).toBeTruthy();
  router.dispose();
});

it("모션 로고를 누르면 바로 언어 선택으로 넘어가고 남은 재생 시간이 화면을 다시 바꾸지 않는다", async () => {
  const finishSplash = vi.fn();
  Object.assign(window, { placeGallery: { initial: new Promise(() => {}), warmSplash: vi.fn(), finishSplash } });
  const router = await enter();
  act(() => vi.advanceTimersByTime(300));
  fireEvent.click(screen.getByAltText("SEOUL404"));
  expect(screen.queryByRole("status")).toBeNull();
  expect(finishSplash).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  fireEvent.click(screen.getByText("SKIP"));
  act(() => vi.advanceTimersByTime(5400));
  expect(screen.getByText("게스트로 시작하기")).toBeTruthy();
  router.dispose();
});

it("이미지 요청이 끝나지 않거나 실패해도 재생 시간을 바꾸지 않는다", async () => {
  const warmSplash = vi.fn();
  const finishSplash = vi.fn();
  Object.assign(window, { placeGallery: { initial: new Promise(() => {}), warmSplash, finishSplash } });
  const router = await enter();
  fireEvent.error(screen.getByAltText("SEOUL404"));
  act(() => vi.advanceTimersByTime(16));
  expect(warmSplash).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(16));
  expect(warmSplash).toHaveBeenCalledTimes(1);
  act(() => vi.advanceTimersByTime(5399 - 32));
  expect(finishSplash).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByText("이 언어로 할래요")).toBeTruthy();
  expect(finishSplash).toHaveBeenCalledTimes(1);
  router.dispose();
});

it("게스트 시작부터 첫 선물을 받고 발견 투어로 진입한다", async () => {
  const router = await enter();
  act(() => vi.advanceTimersByTime(5400));
  vi.useRealTimers();
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  fireEvent.click(screen.getByText("SKIP"));
  fireEvent.click(screen.getByText("게스트로 시작하기"));
  fireEvent.click(screen.getByText("선물 받기"));
  expect(await screen.findByText("지도")).toBeTruthy();
  expect(router.state.location.state).toEqual({ welcomeTour: true });
  router.dispose();
});

it("로고를 바로 눌러도 언어 선택의 글꼴이 준비될 때까지 로고를 유지한다", async () => {
  let loaded!: () => void;
  const fonts = { ready: new Promise<void>(resolve => { loaded = resolve; }), status: "loading" };
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  try {
    const router = await enter();
    const choices = screen.getByText("한국어").closest(".pr-lang")!;
    expect(choices.hasAttribute("inert")).toBe(true);
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.click(screen.getByAltText("SEOUL404"));
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole("status")).toBeTruthy();
    expect(choices.hasAttribute("data-fonts-pending")).toBe(true);
    await act(async () => { loaded(); await fonts.ready; });
    expect(screen.queryByRole("status")).toBeNull();
    expect(choices.hasAttribute("inert")).toBe(false);
    expect(choices.hasAttribute("data-fonts-pending")).toBe(false);
    expect(screen.getByRole("button", { name: "日本語" })).toBeTruthy();
    router.dispose();
  } finally {
    Reflect.deleteProperty(document, "fonts");
  }
});

it("글꼴을 기다린 뒤 야경의 2.5초가 시작된다", async () => {
  const router = await enter();
  act(() => vi.advanceTimersByTime(5400));
  let loaded!: () => void;
  const fonts = { ready: new Promise<void>(resolve => { loaded = resolve; }), status: "loading" };
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  try {
    fireEvent.click(screen.getByText("SKIP"));
    act(() => vi.advanceTimersByTime(1500));
    await act(async () => { loaded(); await fonts.ready; });
    act(() => vi.advanceTimersByTime(2499));
    expect(screen.getByAltText("서울에 도착한 포포")).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText("게스트로 시작하기")).toBeTruthy();
    router.dispose();
  } finally {
    Reflect.deleteProperty(document, "fonts");
  }
});
