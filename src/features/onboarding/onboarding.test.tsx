// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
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
  const router = await enter();
  act(() => vi.advanceTimersByTime(300));
  fireEvent.click(screen.getByAltText("SEOUL404"));
  expect(screen.queryByRole("status")).toBeNull();
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  fireEvent.click(screen.getByText("SKIP"));
  act(() => vi.advanceTimersByTime(5400));
  expect(screen.getByText("게스트로 시작하기")).toBeTruthy();
  router.dispose();
});

it("이미지 표시가 실패해도 재생 시간을 바꾸지 않는다", async () => {
  const router = await enter();
  fireEvent.error(screen.getByAltText("SEOUL404"));
  act(() => vi.advanceTimersByTime(5399));
  expect(screen.getByRole("status")).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByText("이 언어로 할래요")).toBeTruthy();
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

it("로고를 누르면 관계없는 문서 글꼴이 로딩 중이어도 언어 선택을 조작한다", async () => {
  let loaded!: () => void;
  const fonts = { ready: new Promise<void>(resolve => { loaded = resolve; }), status: "loading" };
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  try {
    const router = await enter();
    const choices = screen.getByText("한국어").closest(".pr-lang")!;
    expect(choices.hasAttribute("inert")).toBe(true);
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.click(screen.getByAltText("SEOUL404"));

    expect(screen.queryByRole("status")).toBeNull();
    expect(choices.hasAttribute("inert")).toBe(false);
    expect(choices.hasAttribute("data-fonts-pending")).toBe(false);
    expect(screen.getByRole("button", { name: "日本語" })).toBeTruthy();
    await act(async () => { loaded(); await fonts.ready; });
    router.dispose();
  } finally {
    Reflect.deleteProperty(document, "fonts");
  }
});

it.each([
  ["日本語", "日本語で始める", "カカオで続ける", "Googleで続ける", "Appleで続ける"],
  ["中文", "使用中文", "使用 Kakao 继续", "使用 Google 继续", "使用 Apple 继续"],
])("첫 %s 선택과 계정 버튼 표시가 언어 스타일시트를 기다리지 않는다", async (language, confirm, ...providers) => {
  const router = await enter();
  fireEvent.click(screen.getByAltText("SEOUL404"));
  const option = screen.getByRole("button", { name: language });
  fireEvent.click(option);
  expect(option.getAttribute("aria-pressed")).toBe("true");
  expect(document.querySelector('link[rel="stylesheet"]')).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: confirm }));
  fireEvent.click(screen.getByText("SKIP"));
  for (const name of providers) {
    const button = screen.getByRole("button", { name });
    expect(button.querySelector("img")?.src).toMatch(/^data:image\/svg\+xml/);
  }
  router.dispose();
});

it("인트로 영상이 끝나면 넘어가고, 재생할 수 없으면 야경을 2.5초 보여 준다", async () => {
  const router = await enter();
  act(() => vi.advanceTimersByTime(5400));
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  act(() => vi.advanceTimersByTime(20000));
  const [hevc, h264] = screen.getByLabelText("서울에 도착한 포포").querySelectorAll("source");
  fireEvent.error(hevc);
  expect(screen.queryByAltText("서울에 도착한 포포")).toBeNull();
  fireEvent.error(h264);
  expect(screen.getByAltText("서울에 도착한 포포").getAttribute("src")).toBe("/v8/onboarding/intro-night.webp");
  act(() => vi.advanceTimersByTime(2499));
  expect(screen.queryByText("게스트로 시작하기")).toBeNull();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.getByText("게스트로 시작하기")).toBeTruthy();
  router.dispose();
});
