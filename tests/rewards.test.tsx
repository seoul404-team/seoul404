// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { games } from "../src/features/games";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(cleanup);

it.each([
  { stars: 2, score: 420, opened: "잠두봉 포토아일랜드" },
  { stars: 3, score: 720, opened: "일미집" },
])("일미집을 목표로 시작한 첫 판에서 별 $stars개를 받으면 $opened 핀이 열린다", async ({ stars, score, opened }) => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  finish(games[0], "from-ilmi", { stars, score, unit: "m" });
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [{ pathname: href.result("from-ilmi"), state: { secretPin: "ilmi" } }],
  });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText("카드 받기"));
  fireEvent.click(await screen.findByText("숨은 명소가 열렸어요!"));
  expect((await screen.findByLabelText("새로 열린 명소")).textContent).toContain(opened);
  if (stars < 3) expect(screen.queryByText("일미집")).toBeNull();
  router.dispose();
});

it("남산의 마지막 카드에서 스탬프와 컷씬을 거쳐 망원동으로 이어진다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  const namsan = games.filter((game) => game.chapter === 1);
  for (const game of namsan) finish(game, game.code, { stars: 1, score: 500, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.result("1-3")] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByText("카드 받기"));
  const stamp = await screen.findByText("스탬프 받기");
  expect(document.querySelectorAll('.ga-cards > [aria-hidden="true"] > i')).toHaveLength(34);
  expect(stamp.getAttribute("href")).toBe(href.chapterClear("1"));
  const cards = document.querySelectorAll(".ga-pair a");
  expect(cards).toHaveLength(2);
  cards.forEach((card) => expect(card.getAttribute("href")).toBe(paths.collection));
  fireEvent.click(stamp);
  expect(await screen.findByText("남산 스탬프를 받았어요!")).toBeTruthy();
  expect(document.querySelectorAll('.ga-clear > [aria-hidden="true"] > i')).toHaveLength(34);
  expect(router.state.location.pathname).toBe(href.chapterClear("1"));
  expect(screen.getByText("13% → 19%")).toBeTruthy();
  expect(screen.getByRole("img", { name: "챕터 스탬프 1 / 5" }).querySelectorAll("img")).toHaveLength(5);
  expect(screen.getByText("마이에서 보기").getAttribute("href")).toBe(paths.my);
  fireEvent.click(screen.getByText("다음 이야기 보기"));
  fireEvent.click(await screen.findByText("SKIP"));
  expect(document.querySelector('.ga-celebrate')).toBeNull();
  await screen.findByRole("button", { name: "2-1 시장 카드 뒤집기", pressed: true });
  expect(router.state.location).toMatchObject({
    pathname: paths.exploration,
    state: { code: "2-1" },
    search: "",
  });
  router.dispose();
});

it("획득하지 않은 스탬프에는 컨페티를 표시하지 않는다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.chapterClear("1")] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  expect(await screen.findByText("게임 목록 보기")).toBeTruthy();
  expect(document.querySelector('.ga-clear > [aria-hidden="true"] > i')).toBeNull();
  router.dispose();
});

it("마지막 게임 보상에서 엔딩과 전체 기록을 열고 도감으로 돌아간다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, finishComic } = await import("../src/features/progress");
  for (const game of games) {
    finish(game, "full-" + game.code, { stars: 3, score: 9000, unit: "점" });
    if (game.chapter && game.chapter !== games[games.indexOf(game) + 1]?.chapter)
      finishComic(game.chapter);
  }
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [href.cards("full-5-4")],
  });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  expect(screen.getByText("카드 2장을 받았어요")).toBeTruthy();
  fireEvent.click(screen.getByText("스탬프 받기"));
  expect(await screen.findByText("을지로 스탬프를 받았어요!")).toBeTruthy();
  fireEvent.click(screen.getByText("다음 이야기 보기"));
  fireEvent.click(await screen.findByText("SKIP"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.ending));
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(screen.getByText("내 기록 돌아보기"));
  await screen.findByText("내 서울 탐사 기록");
  expect(router.state.location.pathname).toBe(paths.recap);
  expect(screen.getByText("48")).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: /모은 물건/ }));
  expect(await screen.findByText("31 / 31")).toBeTruthy();
  router.dispose();
});

it("망원동 2-1은 유명한 곳 카드와 새로 열린 숨은 명소 안내를 구분한다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, finishComic } = await import("../src/features/progress");
  for (const game of games.filter((game) => game.chapter === 1)) {
    finish(game, game.code, { stars: 1, score: 300, unit: "점" });
  }
  finishComic(1);
  finish(games.find((game) => game.code === "2-1")!, "market-run", { stars: 1, score: 2500, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("market-run")] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  expect(await screen.findByRole("link", { name: "훈훈호떡 장소 카드 도감에서 보기" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "호떡 쿠션 물건 카드 도감에서 보기" })).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: /숨은 명소가 열렸어요!/ }));
  expect((await screen.findByLabelText("새로 열린 명소")).textContent).toContain("알맹상점 망원점");
  expect(router.state.location).toMatchObject({
    pathname: paths.discover,
    state: { focus: "mangwon-24", area: "mangwon", reveal: true },
  });
  router.dispose();
});

it("가운데 동네가 비어 있어도 복구율의 별은 끝낸 동네 수만큼 왼쪽부터 켜진다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  // 예전 기록이 있으면 3장보다 4장이 먼저 끝나 있을 수 있다.
  for (const game of games.filter(({ chapter }) => [1, 2, 4].includes(chapter)))
    finish(game, game.code, { stars: 1, score: 500, unit: "점" });
  const lit = (box: Element) => {
    const [first, , , , last, ...rest] = [...box.querySelectorAll("img")].map(image => image.src);
    expect(rest).toEqual([]);
    expect(first).not.toBe(last);
    return [...box.querySelectorAll("img")].map(image => image.src === first);
  };
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.chapterClear("4")] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  expect(lit(await screen.findByRole("img", { name: "챕터 스탬프 3 / 5" }))).toEqual([true, true, true, false, false]);
  await router.navigate(paths.base);
  expect(lit(await screen.findByRole("img", { name: "챕터 완료 3 / 5" }))).toEqual([true, true, true, false, false]);
  router.dispose();
});
