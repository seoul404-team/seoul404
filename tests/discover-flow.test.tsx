// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";
import { mockLocation } from "./mockLocation";
import { areas, places } from "../src/features/places";
import { hasMapPoint, mapPoint } from "../src/features/discover/data/map";

HTMLElement.prototype.scrollTo = () => {};
const key = "seoul404:local-v8:1";
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  mockLocation();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function visit(url: string) {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [url] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

it("위치 헤더는 내 위치를 묻고, 동네 핀만 표시하고 숨은 명소는 동네에서 접근한다", async () => {
  const router = await visit(paths.discover);
  const head = screen.getByRole("button", { name: "내 위치 확인" });
  const pin = head.querySelector<HTMLElement>('.line-icon[data-icon="map-pin"]');
  expect(pin?.style.backgroundImage).toContain("data:image/svg+xml");
  fireEvent.click(head);
  fireEvent.click(await screen.findByText("이번만 확인"));
  expect(await screen.findByLabelText("포포 · 내 위치")).toBeTruthy();
  expect(router.state.location.pathname).toBe(paths.streetMap);
  fireEvent.click(screen.getByLabelText("뒤로"));
  fireEvent.click(await screen.findByLabelText("망원동 동네 보기"));
  await screen.findByRole("heading", { name: "망원동" });
  expect(router.state.location.pathname).toBe("/discover/districts/mangwon");
  await act(() => router.navigate(-1));
  expect(within(screen.getByLabelText("지도 영역")).queryByLabelText(/숨은 명소 ·/)).toBeNull();
  fireEvent.click(screen.getByLabelText("을지로 동네 보기"));
  fireEvent.click(await screen.findByText(/전자상가 꼭대기/));
  await screen.findByText("잠금 해제 방법 보기");
  expect(screen.queryByText("세운옥상")).toBeNull();
  expect(router.state.location).toMatchObject({ pathname: "/places/euljiro-28", search: "" });
  router.dispose();
});

it("서울 지도에서 이동과 확대, 내 위치 복귀, 필터와 목록 전환을 지원한다", async () => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  const districts = within(grid).getAllByRole("link", { name: /동네 보기$/ });
  expect(districts.map((link) => link.getAttribute("href")).sort()).toEqual(
    areas.map((area) => "/discover/districts/" + area).sort(),
  );
  const map = screen.getByLabelText("서울 발견 지도");
  fireEvent.doubleClick(grid);
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  expect(map.style.getPropertyValue("--zoom")).toBe("1.5");
  expect(map.style.getPropertyValue("--offset-x")).toBe("-10%");
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("이번만 확인"));
  await screen.findByLabelText("포포 · 내 위치");
  fireEvent.click(screen.getByLabelText("뒤로"));
  const restored = await screen.findByLabelText("서울 발견 지도");
  expect(restored.style.getPropertyValue("--zoom")).toBe("1");
  expect(restored.style.getPropertyValue("--offset-x")).toBe("0%");
  const filters = within(screen.getByLabelText("장소 필터"));
  expect(filters.getAllByRole("button").map((b) => b.textContent)).toEqual([
    "전체",
    "먹거리",
    "카페/바",
    "볼거리",
    "산책",
    "숨은 명소",
    "저장한 곳",
  ]);
  fireEvent.click(filters.getByRole("button", { name: "먹거리" }));
  await filters.findByRole("button", { name: "먹거리", pressed: true });
  fireEvent.click(screen.getByLabelText("목록으로 보기"));
  await screen.findByText("훈훈호떡");
  expect(screen.queryByText("N서울타워")).toBeNull();
  expect(router.state.location).toMatchObject({
    pathname: paths.placeList,
    state: { filter: "먹거리" },
    search: "",
  });
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByRole("button", { name: "먹거리", pressed: true });
  router.dispose();
});

it("접힌 시트를 열고 코스로 이동한 뒤 돌아와 지도를 누르면 다시 닫힌다", async () => {
  const router = await visit(paths.discover);
  const handle = screen.getByRole("button", { name: "이런 곳 어때요?" });
  expect(handle.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByText("망원동 반나절 코스")).toBeNull();
  fireEvent.click(handle);
  fireEvent.click(await screen.findByText("망원동 반나절 코스"));
  await screen.findByText("망리단길");
  expect(router.state.location.pathname).toBe("/discover/courses/mangwon");
  await act(() => router.navigate(-1));
  await screen.findByText("비 오는 날 가기 좋은 곳");
  fireEvent.click(screen.getByLabelText("지도 영역"));
  await screen.findByRole("button", { name: "이런 곳 어때요?", expanded: false });
  expect(screen.queryByText("망원시장")).toBeNull();
  router.dispose();
});

it("각 동네의 장소 좌표가 서로 겹치지 않는다", () => {
  for (const area of areas) {
    const all = places.filter((p) => p.area === area && hasMapPoint(p.id));
    const slots = all.map((p) => mapPoint(p.id));
    expect(new Set(slots.map((slot) => slot!.join())).size).toBe(all.length);
  }
});

it("승차권 검색과 기록 삭제는 게임 카드 수 및 기존 저장 데이터를 변경하지 않는다", async () => {
  localStorage.setItem(key, JSON.stringify({ gift: true, onboarded: true, saved: ["tower"] }));
  const router = await visit(paths.collection);
  expect(screen.getByText("0 / 32")).toBeTruthy();
  fireEvent.click(screen.getByText("무엇을 찾고 있냥?"));
  const input = await screen.findByRole("searchbox");
  fireEvent.change(input, { target: { value: "승차권" } });
  fireEvent.click(screen.getByText("서울행 승차권"));
  expect(screen.getByRole("dialog", { name: "서울행 승차권" })).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!).recentSearches).toEqual(["승차권"]);
  cleanup();
  router.dispose();
  vi.resetModules();
  const reopened = await visit(paths.search);
  fireEvent.click(screen.getByText("기록 지우기"));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({
    recentSearches: [],
    gift: true,
    saved: ["tower"],
  });
  reopened.dispose();
});

it("빈 회로에서 잠긴 동네를 요청해도 게임을 노출하지 않고 안내한다", async () => {
  const router = await visit(paths.recovery);
  expect(screen.getByText("0%")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("성수 게임 0 / 3"));
  expect((await screen.findByRole("status")).textContent).toContain("1-1 끝없는 남산");
  expect(screen.queryByText("4-1 서울숲 따릉이")).toBeNull();
  expect(router.state.location).toMatchObject({ pathname: paths.gameList, state: { chapter: 4 } });
  router.dispose();
});

it("단일 지도에서 장소를 열고 정보와 저장 상태를 공유한다", async () => {
  const router = await visit(paths.discover);
  expect(screen.queryByLabelText("남산 둘러보기")).toBeNull();
  expect(screen.getAllByRole("main")).toHaveLength(1);
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  fireEvent.click(await screen.findByText("N서울타워"));
  fireEvent.click(await screen.findByText("저장하기"));
  expect(router.state.location).toMatchObject({ pathname: "/places/tower", search: "" });
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByRole("heading", { name: "N서울타워" });
  expect(router.state.location.pathname).toBe(href.placeMap("tower"));
  fireEvent.click(screen.getByText("정보 보기"));
  expect(await screen.findByRole("button", { name: "저장 취소" })).toBeTruthy();
  await act(() => router.navigate(paths.saved));
  expect(screen.getByText("N서울타워")).toBeTruthy();
  router.dispose();
});

it("보류된 훈훈호떡은 기본 추천과 핀에서 빼고 원본과 획득 카드는 유지한다", async () => {
  localStorage.setItem(
    key,
    JSON.stringify({
      onboarded: true,
      viewedChapters: [1],
      best: { "1-1": 1, "1-2": 1, "1-3": 1, "1-4": 1, "2-1": 1 },
    }),
  );
  const router = await visit(paths.discover);
  expect(within(screen.getByLabelText("지도 영역")).queryByRole("link", { name: "훈훈호떡" })).toBeNull();
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  await screen.findByText("우이락 망원본점");
  expect(screen.queryByText("훈훈호떡")).toBeNull();
  fireEvent.click(screen.getByText("목록으로 보기"));
  fireEvent.click(await screen.findByText("훈훈호떡"));
  fireEvent.click(await screen.findByRole("button", { name: /같이 받은 물건 카드/ }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
  expect(router.state.location).toMatchObject({ pathname: "/places/hotteok", search: "" });
  router.dispose();
});

it("강변의 잠긴 벤치는 게임으로, 망원시장은 장소 요약과 동네 지도로 이어진다", async () => {
  const router = await visit(paths.discover);
  expect(within(screen.getByLabelText("지도 영역")).queryByLabelText(/숨은 명소 ·/)).toBeNull();
  fireEvent.click(screen.getByLabelText("망원동 동네 보기"));
  fireEvent.click(await screen.findByText(/옛사람들이 강을 바라보던/));
  const open = await screen.findByText("잠금 해제 방법 보기");
  expect(open.getAttribute("href")).toBe(paths.exploration);
  expect(
    within(
      screen.getByRole("heading", { name: /옛사람들이 강을 바라보던/ }).closest("section")!,
    ).getByText(/2-2 한강 라면을 깨면/),
  ).toBeTruthy();
  fireEvent.click(open);
  expect((await screen.findByRole("status")).textContent).toContain("1-1 끝없는 남산");
  expect(screen.queryByTitle(/미니게임/)).toBeNull();
  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  fireEvent.click(await screen.findByText("망원시장"));
  await screen.findByText("10:00–21:00 · 점포별 상이");
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByRole("heading", { name: "망원시장" });
  expect(router.state.location.pathname).toBe(href.placeMap("market"));
  router.dispose();
});

it("동네 지도에서는 해금한 장소만 개별 핀으로 표시하고 서울 개요에는 동네 버튼만 남긴다", async () => {
  const router = await visit(paths.discover);
  expect(within(screen.getByLabelText("지도 영역")).getAllByRole("link")).toHaveLength(areas.length);
  await act(() => router.navigate(href.districtMap("mangwon")));
  const grid = () => within(screen.getByLabelText("지도 영역"));
  expect(grid().queryByRole("link", { name: "망원정" })).toBeNull();
  expect(grid().queryByRole("link", { name: "서울함공원" })).toBeNull();
  const { finish, finishComic } = await import("../src/features/progress");
  const { games } = await import("../src/features/games");
  act(() => {
    for (const g of games.filter((g) => g.chapter === 1))
      finish(g, g.code, { stars: 1, score: 500, unit: "점" });
    finishComic(1);
    for (const g of games.filter((g) => ["2-1", "2-2"].includes(g.code)))
      finish(g, g.code, { stars: 1, score: 500, unit: "점" });
  });
  expect(grid().getByRole("link", { name: "망원정" }).getAttribute("href")).toBe("/places/riverside");
  expect(grid().queryByRole("link", { name: "서울함공원" })).toBeNull();
  await act(() => router.navigate(paths.discover));
  expect(grid().getAllByRole("link")).toHaveLength(areas.length);
  router.dispose();
});
