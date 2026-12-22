// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

it("남산의 마지막 카드에서 스탬프와 컷씬을 거쳐 망원동으로 이어진다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  const namsan = games.filter((game) => game.chapter === 1);
  for (const game of namsan) finish(game, game.code, { stars: 1, score: 500, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.result("1-4")] });
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByText("받은 카드 보기"));
  const stamp = await screen.findByText("스탬프 받기");
  expect(document.querySelectorAll('.ga-cards > [aria-hidden="true"] > i')).toHaveLength(34);
  fireEvent.click(stamp);
  expect(await screen.findByText("남산 스탬프를 받았어요!")).toBeTruthy();
  expect(document.querySelectorAll('.ga-clear > [aria-hidden="true"] > i')).toHaveLength(34);
  expect(router.state.location.pathname).toBe(href.chapterClear("1"));
  expect(screen.getByText("여권에서 보기").getAttribute("href")).toBe(paths.passport);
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
  render(<RouterProvider router={router} />);
  expect(await screen.findByText("게임 목록 보기")).toBeTruthy();
  expect(document.querySelector('.ga-clear > [aria-hidden="true"] > i')).toBeNull();
  router.dispose();
});

it("마지막 보너스 보상에서 엔딩과 전체 기록을 열고 도감으로 돌아간다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, finishComic } = await import("../src/features/progress");
  for (const game of games) {
    finish(game, "full-" + game.code, { stars: 3, score: 9000, unit: "점" });
    if (game.chapter && game.chapter !== games[games.indexOf(game) + 1]?.chapter)
      finishComic(game.chapter);
  }
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [href.cards("full-bonus-2")],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("카드 1장을 받았어요")).toBeTruthy();
  fireEvent.click(screen.getByText("엔딩 보기"));
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(screen.getByText("내 기록 돌아보기"));
  await screen.findByText("내 서울 탐사 기록");
  expect(router.state.location.pathname).toBe(paths.recap);
  expect(screen.getByText("51")).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: /모은 물건/ }));
  expect(await screen.findByText("32 / 32")).toBeTruthy();
  router.dispose();
});
