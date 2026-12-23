// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
const key = "seoul404:local-v8:1";
beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

async function throughSplash(enter: () => ReturnType<typeof open>) {
  vi.useFakeTimers();
  const router = await enter();
  await act(() => vi.advanceTimersByTimeAsync(0));
  expect(screen.getByLabelText("서울404 시작")).toBeTruthy();
  act(() => vi.advanceTimersByTime(5400));
  vi.useRealTimers();
  return router;
}

async function open(path = "/") {
  vi.resetModules();
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

// 안내 제목을 차례로 확인하며 누른다.
async function tour(...titles: string[]) {
  for (const title of titles) fireEvent.click(await screen.findByText(title));
}
const discoverTour = ["여기는 발견이야!", "지도 아이콘을 눌러봐!", "어디 갈지 고민될 땐 여기!", "여기는 가이드야!"];
const baseTour = ["여기가 내 기지야!", "서울 데이터를 복구해줘!", "별을 모으면 선물이 있어!", "이제 게임하러 가자!"];

async function openBrowser(path: string, type: NavigationTimingType) {
  vi.resetModules();
  const { createSeoulRouter } = await import("../src/app/router");
  window.history.replaceState(null, "", path);
  const getEntries = window.performance.getEntriesByType;
  window.performance.getEntriesByType = (kind) =>
    kind === "navigation" ? [{ type } as PerformanceNavigationTiming] : [];
  try {
    const router = createSeoulRouter();
    render(<RouterProvider router={router} />);
    return router;
  } finally {
    window.performance.getEntriesByType = getEntries;
  }
}

it.each(["/", paths.onboarding])("기본 진입 %s 에서는 기존 기록을 유지하고 스플래시부터 시작한다", async (path) => {
  const existing = { onboarded: true, gift: true, best: { "1-1": 2 }, saved: ["tower"] };
  localStorage.setItem(key, JSON.stringify(existing));
  const router = await openBrowser(path, "navigate");
  expect(await screen.findByLabelText("서울404 시작")).toBeTruthy();
  expect(router.state.location.pathname).toBe(paths.onboarding);
  expect(screen.queryByLabelText("서울 발견 지도")).toBeNull();
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ ...existing, nickname: expect.any(String) });
  router.dispose();
});

it.each([
  [href.placeMap("coex"), "코엑스"],
  [href.districtMap("namsan"), "N서울타워"],
  [href.districtPlaces("gangnam"), "강남 장소 목록"],
])("공유 주소 %s 는 새로고침해도 같은 지점에서 시작한다", async (url, name) => {
  const router = await openBrowser(url, "reload");
  expect(await screen.findByRole("heading", { name })).toBeTruthy();
  expect(router.state.location.pathname).toBe(url);
  router.dispose();
});

it("게임 주소에서 새로고침하면 스플래시부터 안내를 다시 보고 저장된 게임 정보는 유지한다", async () => {
  const existing = {
    onboarded: true,
    gift: true,
    nickname: "기존 여행자",
    saved: ["tower"],
    best: { "1-1": 3 },
    equipped: ["자물쇠"],
    sound: false,
    linked: "Google",
  };
  localStorage.setItem(key, JSON.stringify(existing));
  const router = await throughSplash(() => openBrowser("/games/1-1/play", "reload"));
  expect(router.state.location).toMatchObject({ pathname: paths.onboarding, search: "" });
  expect(router.state.historyAction).toBe("REPLACE");
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  fireEvent.click(screen.getByText("SKIP"));
  fireEvent.click(screen.getByText("게스트로 시작하기"));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject(existing);
  fireEvent.click(screen.getByText("선물 받기"));
  await tour(...discoverTour);
  expect(await screen.findByText("6%")).toBeTruthy();
  expect(screen.getByText("서울 데이터 복구율")).toBeTruthy();
  expect(screen.getByText("1-2 남산 돈까스 ›")).toBeTruthy();
  await tour(...baseTour);
  expect(await screen.findByText("2 / 32")).toBeTruthy();
  expect(screen.getByText("자물쇠")).toBeTruthy();
  expect(screen.getByText("잠두봉 포토아일랜드")).toBeTruthy();
  await tour("나랑 같이 서울을 모아보자!");
  expect(await screen.findByLabelText("업적")).toBeTruthy();
  await tour("업적도 노려봐!");
  await screen.findByLabelText("서울 발견 지도");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: null });
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject(existing);
  await act(() => router.navigate(paths.my));
  expect(router.state.location.pathname).toBe(paths.my);
  router.dispose();
});

it("안내 중 새로고침해도 이전 단계를 덮어쓰지 않고 스플래시부터 보여 준다", async () => {
  const existing = { onboarded: false, gift: true, welcomeStep: "base", saved: ["tower"] };
  localStorage.setItem(key, JSON.stringify(existing));
  const router = await throughSplash(() => openBrowser(paths.base, "reload"));
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject(existing);
  router.dispose();
});

it("승차권이 없는 기존 사용자도 수령할 때만 승차권이 저장된다", async () => {
  const existing = { onboarded: true, best: { "1-1": 2 }, saved: ["tower"] };
  localStorage.setItem(key, JSON.stringify({ ...existing, gift: false }));
  const router = await throughSplash(() => openBrowser(paths.discover, "reload"));
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  fireEvent.click(screen.getByText("SKIP"));
  fireEvent.click(screen.getByText("게스트로 시작하기"));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ ...existing, gift: false });
  fireEvent.click(screen.getByText("선물 받기"));
  await screen.findByText("여기는 발견이야!");
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ ...existing, gift: true });
  router.dispose();
});

it.each(["navigate", "back_forward"] as const)("%s 진입은 원래 URL을 유지한다", async (type) => {
  const router = await openBrowser(paths.my, type);
  expect(router.state.location.pathname).toBe(paths.my);
  expect(screen.queryByLabelText("서울404 시작")).toBeNull();
  router.dispose();
});

it("첫 방문 → 언어 → 이야기 → 게스트 → 선물 → 세 탭 안내 → 재방문", async () => {
  const router = await throughSplash(() => open());
  expect(router.state.location.pathname).toBe(paths.onboarding);
  expect(screen.queryByLabelText("주 메뉴")).toBeNull();
  expect(document.querySelector('[data-node-id="3188:16021"]')).not.toBeNull();
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  expect(screen.getByAltText("서울에 도착한 포포").getAttribute("src")).toBe("/v8/onboarding/intro-night.webp");
  fireEvent.click(screen.getByText("SKIP"));
  expect(document.querySelector('[data-node-id="3188:16231"]')).not.toBeNull();
  fireEvent.click(screen.getByText("게스트로 시작하기"));
  expect(document.querySelector('[data-node-id="3188:15262"]')).not.toBeNull();
  const pieces = Array.from(document.querySelectorAll<HTMLElement>('.pr-gift > [aria-hidden="true"] > i'));
  const offset = (piece: HTMLElement, key: string) => parseFloat(piece.style.getPropertyValue(key));
  expect(pieces).toHaveLength(34);
  expect(pieces.every(p => p.style.backgroundColor && !p.style.backgroundImage)).toBe(true);
  expect(new Set(pieces.map(p => p.style.backgroundColor)).size).toBe(5);
  expect(pieces.filter(p => offset(p, "--launch-x") < 0 && offset(p, "--reach") > 0)).toHaveLength(17);
  expect(pieces.filter(p => offset(p, "--launch-x") === 100 && offset(p, "--reach") < 0)).toHaveLength(17);
  expect(pieces.every(p => offset(p, "--rise") < 0)).toBe(true);
  for (const direction of [1, -1]) {
    const side = pieces.filter(p => Math.sign(offset(p, "--reach")) === direction);
    const distances = side.map(p => Math.abs(offset(p, "--reach")));
    expect(Math.min(...distances)).toBeLessThan(50);
    expect(Math.max(...distances)).toBeGreaterThan(75);
    for (const duration of ["--ascent", "--descent"]) {
      expect(new Set(side.map(p => offset(p, duration))).size).toBeGreaterThan(8);
    }
  }
  fireEvent.click(screen.getByText("선물 받기"));
  await screen.findByText("여기는 발견이야!");
  const map = screen.getByLabelText("서울 발견 지도");
  expect(map.closest("main")?.hasAttribute("inert")).toBe(true);
  expect(map.contains(screen.getByLabelText("장소 검색"))).toBe(true);
  expect(screen.getByLabelText("추천 장소")).toBeTruthy();
  expect(document.querySelector(".pr-map-example")).toBeNull();
  expect(document.querySelector(".pr-gift")).toBeNull();
  expect(screen.queryByText("강남역")).toBeNull();
  await tour(...discoverTour);
  expect(await screen.findByText("0%")).toBeTruthy();
  expect(screen.getByText("서울 데이터 복구율")).toBeTruthy();
  expect(screen.getByText("1-1 끝없는 남산 ›")).toBeTruthy();
  expect(screen.queryByText(/^D-/)).toBeNull();
  expect(document.querySelectorAll('[data-earned="true"]')).toHaveLength(0);
  await tour(...baseTour);
  expect(await screen.findByText("서울행 승차권")).toBeTruthy();
  expect(screen.getByText("0 / 32")).toBeTruthy();
  expect(screen.queryByText("옛날 꿀호떡")).toBeNull();
  expect(screen.queryByText("NEW")).toBeNull();
  expect(screen.getByText("무엇을 찾고 있냥?").closest("main")?.hasAttribute("inert")).toBe(true);
  expect(screen.queryByLabelText("도감 안내")).toBeNull();
  expect(router.state.location.pathname).toBe(paths.collection);
  await tour("나랑 같이 서울을 모아보자!");
  expect(await screen.findByLabelText("업적")).toBeTruthy();
  await tour("업적도 노려봐!");
  await screen.findByLabelText("서울 발견 지도");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state: null });
  expect(screen.queryByText("0 / 32")).toBeNull();
  expect(JSON.parse(localStorage.getItem(key)!).best).toEqual({});
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ gift: true, onboarded: true });
  cleanup();
  router.dispose();
  const reopened = await open();
  await screen.findByLabelText("서울 발견 지도");
  expect(reopened.state.historyAction).toBe("REPLACE");
  expect(screen.queryByLabelText("포포의 첫 안내")).toBeNull();
  fireEvent.click(screen.getByText("MY"));
  fireEvent.click(await screen.findByText("시작 이야기 다시 보기"));
  expect(await screen.findByAltText("서울에 도착한 포포")).toBeTruthy();
  expect(reopened.state.location.pathname).toBe(paths.intro);
  fireEvent.click(screen.getByText("SKIP"));
  await screen.findByText("마이");
  expect(reopened.state.location.pathname).toBe(paths.my);
  reopened.dispose();
});

it("중단된 안내를 이어 보고 건너뛰어도 기존 데이터와 승차권을 유지한다", async () => {
  localStorage.setItem(
    key,
    JSON.stringify({ gift: true, welcomeStep: "base", saved: ["tower"], best: { "1-1": 2 } }),
  );
  const router = await open();
  expect(await screen.findByText("여기가 내 기지야!")).toBeTruthy();
  fireEvent.click(screen.getByText("SKIP"));
  await screen.findByLabelText("서울 발견 지도");
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({
    gift: true,
    onboarded: true,
    saved: ["tower"],
    best: { "1-1": 2 },
  });
  await act(() => router.navigate(paths.onboarding));
  await screen.findByLabelText("서울 발견 지도");
  expect(screen.queryByText("선물 받기")).toBeNull();
  router.dispose();
});

it("첫 안내에서 여행 날짜를 유지하고 실제 기지와 도감에 남산 기록을 반영한다", async () => {
  vi.setSystemTime(new Date(2026, 11, 21, 15));
  localStorage.setItem(
    key,
    JSON.stringify({
      gift: true,
      welcomeStep: "base",
      trip: { start: "2026-12-24", end: "2026-12-29" },
      best: { "1-1": 1, "1-2": 2, "1-3": 3, "1-4": 1 },
      runs: [
        {
          id: "last",
          code: "1-4",
          first: true,
          score: 108,
          stars: 1,
          unit: "칸",
          delta: 1,
          total: 7,
          chapterClear: true,
          complete: false,
          record: true,
        },
      ],
    }),
  );
  const router = await open();
  expect(await screen.findByText("서울 데이터 복구율")).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!).trip.start).toBe("2026-12-24");
  expect(screen.getByText("24%")).toBeTruthy();
  expect(screen.getByLabelText("챕터 완료 1 / 5")).toBeTruthy();
  expect(screen.getByAltText("남산 완료")).toBeTruthy();
  await tour(...baseTour);
  expect(await screen.findByText("8 / 32")).toBeTruthy();
  expect(screen.getByText("계단 블록")).toBeTruthy();
  router.dispose();
});

it("바탕을 눌러도 한 단계씩 넘어가고 SKIP은 바로 끝낸다", async () => {
  localStorage.setItem(key, JSON.stringify({ gift: true, welcomeStep: "discover" }));
  const router = await open();
  await screen.findByText("여기는 발견이야!");
  fireEvent.click(screen.getByRole("dialog"));
  expect(await screen.findByText("지도 아이콘을 눌러봐!")).toBeTruthy();
  expect(screen.getByText("2 / 10")).toBeTruthy();
  fireEvent.click(document.querySelector(".pr-shade")!);
  expect(await screen.findByText("3 / 10")).toBeTruthy();
  expect(document.querySelector('.sm-map[data-expanded="true"]')).not.toBeNull();
  fireEvent.click(document.querySelector(".pr-shade")!);
  expect(await screen.findByText("여기는 가이드야!")).toBeTruthy();
  expect(router.state.location.pathname).toBe(paths.guides);
  expect(JSON.parse(localStorage.getItem(key)!).welcomeStep).toBe("discover");
  fireEvent.click(screen.getByText("SKIP"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: null });
  expect(JSON.parse(localStorage.getItem(key)!).onboarded).toBe(true);
  router.dispose();
});

it("언어 선택과 게스트 진행 단계를 다시 열고 선택한 언어로 안내한다", async () => {
  const first = await throughSplash(() => open());
  fireEvent.click(screen.getByText("English"));
  fireEvent.click(screen.getByText("Use English"));
  fireEvent.click(screen.getByText("SKIP"));
  expect(screen.getByText("Continue with Google").hasAttribute("disabled")).toBe(false);
  cleanup();
  first.dispose();
  const resumed = await open();
  fireEvent.click(await screen.findByText("Continue as guest"));
  fireEvent.click(screen.getByText("Claim gift"));
  await screen.findByText("Discover Seoul");
  const map = screen.getByLabelText("서울 발견 지도");
  fireEvent.click(screen.getByText("SKIP"));
  await screen.findByText("Discover");
  expect(screen.getByLabelText("서울 발견 지도")).toBe(map);
  expect(map.closest("main")?.hasAttribute("inert")).toBe(false);
  expect(await screen.findByText("Discover")).toBeTruthy();
  resumed.dispose();
});

it("온보딩에서는 확인 전까지 언어를 저장하지 않고 MY 설정에서는 즉시 저장한다", async () => {
  localStorage.setItem(key, JSON.stringify({ language: "한국어" }));
  const router = await throughSplash(() => openBrowser(paths.onboarding, "navigate"));
  const english = screen.getByRole("button", { name: "English" });
  expect(english.closest(".pr-settings")).toBeNull();
  fireEvent.click(english);
  expect(english.getAttribute("aria-pressed")).toBe("true");
  expect(JSON.parse(localStorage.getItem(key)!).language).toBe("한국어");
  await act(() => router.navigate(paths.language));
  expect(screen.queryByText("SKIP")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "日本語" }));
  expect(JSON.parse(localStorage.getItem(key)!).language).toBe("日本語");
  router.dispose();
});

it.each(["카카오", "구글", "애플"])(
  "%s 버튼은 V8 선물 화면으로 이동하고 실제 계정을 연결하지 않는다",
  async (provider) => {
    localStorage.setItem(key, JSON.stringify({ welcomeStep: "guest" }));
    const router = await open();
    const button = await screen.findByRole("button", { name: provider + "로 계속하기" });
    expect(screen.getByText("기록은 나중에 마이 › 계정 연결에서 옮길 수 있어요")).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(4);
    expect(screen.queryByText(/소셜 로그인|SNS 로그인/)).toBeNull();
    fireEvent.click(button);
    expect(screen.getByText("선물 받기")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(key)!).linked).toBeFalsy();
    router.dispose();
  },
);

it("V8 스플래시와 이야기의 자동 전환 시간을 지킨다", async () => {
  const router = await open(paths.my);
  vi.useFakeTimers();
  await act(() => router.navigate(paths.onboarding));
  expect(screen.getAllByRole("main")).toHaveLength(1);
  expect(screen.queryByRole("complementary", { hidden: true })).toBeNull();
  expect(screen.getByAltText("SEOUL404").getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
  expect(document.head.querySelector('link[rel="preload"][as="image"][href="/v8/profile/gaze.svg"]')).toBeTruthy();
  expect(document.head.querySelector('link[rel="preload"][as="image"][href="/v8/onboarding/intro-night.webp"]')).toBeTruthy();
  act(() => vi.advanceTimersByTime(5399));
  expect(screen.getByLabelText("서울404 시작")).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(screen.queryByLabelText("서울404 시작")).toBeNull();
  expect(screen.getByRole("main").firstElementChild?.getAttribute("data-node-id")).toBe("3188:16021");
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  act(() => vi.advanceTimersByTime(2499));
  expect(screen.getByAltText("서울에 도착한 포포")).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(document.head.querySelector('link[rel="preload"][as="image"][href="/v8/profile/dance.svg"]')).toBeTruthy();
  expect(screen.getByText("게스트로 시작하기")).toBeTruthy();
  router.dispose();
});

it("기존 이용자도 시작 링크로 돌아오면 첫 안내를 다시 강제하지 않는다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded: true, nickname: "이전 여행자" }));
  const router = await open();
  await screen.findByLabelText("서울 발견 지도");
  expect(router.state.location.pathname).toBe(paths.discover);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(JSON.parse(localStorage.getItem(key)!).nickname).toBe("이전 여행자");
  router.dispose();
});
