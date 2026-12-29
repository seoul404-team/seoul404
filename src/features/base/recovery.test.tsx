// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, waitFor, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { href, paths } from "../../shared/navigation/paths";
import { games } from "../games";
import { finish, finishComic, useGameStore } from "../progress";
import { popoColors } from "../../shared/assets/popo";
import { baseRoutes } from "./routes";

afterEach(cleanup);

it("다음 이야기를 보기 전에는 기지와 회로가 이야기로 연결되고 잠긴 게임은 강조하지 않는다", async () => {
  for (const game of games.filter((g) => g.chapter === 1)) {
    finish(game, "chapter-" + game.code, { stars: 1, score: 1, unit: "점" });
  }
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.base] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  const story = () => screen.getByRole("link", { name: /다음 이야기 보기/ });
  expect(story().getAttribute("href")).toBe(href.comic("1"));
  expect(screen.queryByText(/2-1 시장 카드 뒤집기/)).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: /서울 데이터 복구율/ }));
  const board = await screen.findByRole("group", { name: "서울 데이터 복구 회로" });
  expect(story().getAttribute("href")).toBe(href.comic("1"));
  expect(board.querySelector('path[stroke="#fff"]')).toBeNull();
  expect(screen.getByRole("link", { name: /망원동 게임/ }).style.getPropertyValue("--chip")).toBe(
    "#545457",
  );
  expect(decodeURIComponent(board.querySelector("image")!.getAttribute("href")!)).toContain(popoColors[0].body);
  const { result: store } = renderHook(useGameStore);
  act(() => store.current.update({ color: 4 }));
  expect(decodeURIComponent(board.querySelector("image")!.getAttribute("href")!)).toContain(popoColors[4].body);
  act(() => store.current.update({ color: 0 }));
  // 다 깬 동네의 칩은 고른 포포의 색으로 켜진다.
  expect(screen.getByRole("link", { name: /남산 게임/ }).style.getPropertyValue("--chip")).toBe("var(--popo-glow)");
  act(() => finishComic(1));
  expect(await screen.findByText("2-1 시장 카드 뒤집기")).toBeTruthy();
  expect(screen.getByRole("link", { name: "게임하러 가기" }).getAttribute("href")).toBe(
    paths.exploration,
  );
  expect(board.querySelectorAll('path[stroke="#fff"]')).toHaveLength(1);
  router.dispose();
});

it("모두 깬 뒤에도 기지에서는 게임하기로, 회로에서는 엔딩으로 이어진다", async () => {
  for (const game of games) finish(game, "all-" + game.code, { stars: 1, score: 1, unit: "점" });
  for (const chapter of [1, 2, 3, 4]) finishComic(chapter);
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.base] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  expect(screen.getByRole("link", { name: /게임하기.*탐사 맵/ }).getAttribute("href")).toBe(paths.exploration);
  expect(screen.queryByText(/엔딩 보기/)).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: /서울 데이터 복구율/ }));
  expect((await screen.findByRole("link", { name: "엔딩 보기" })).getAttribute("href")).toBe(paths.ending);
  router.dispose();
});
