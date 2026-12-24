// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { games } from "../data/games";

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(cleanup);

async function showResult(id: string, preview?: string) {
  const { createSeoulRoutes } = await import("../../../app/router");
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [{ pathname: href.result(id), state: { preview } }],
  });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

it("첫 성공은 카드로 연결하고 4번째 별을 모은 경우에만 자물쇠를 연다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "tower", { stars: 2, score: 420, unit: "m" });
  finish(games[1], "katsu", { stars: 3, score: 9000, unit: "점" });
  const router = await showResult("katsu");
  fireEvent.click(await screen.findByText("나중에"));
  expect(screen.getByText("9,000점")).toBeTruthy();
  expect(screen.getByText("최고 9,000점")).toBeTruthy();
  expect(screen.getByText("별 +3")).toBeTruthy();
  expect(screen.getByText("전체 5 / 48")).toBeTruthy();
  expect(screen.getByText("꾸미기 아이템이 열렸어요!")).toBeTruthy();
  expect(screen.getByText("남산 돈까스는 접시만큼 커서 유명해요.")).toBeTruthy();
  fireEvent.click(screen.getByText("카드 받기"));
  await screen.findByText("돈까스 접시");
  expect(router.state.location.pathname).toBe(href.cards("katsu"));
  router.dispose();
});

it("재도전은 최고 기록과 실제 증가분을 표시하고 카드 중복 없이 다음 게임으로 이어진다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "best", { stars: 3, score: 800, unit: "m" });
  finish(games[0], "rerun", { stars: 3, score: 680, unit: "m" });
  const preview = "data:image/webp;base64,AAAA";
  const router = await showResult("rerun", preview);
  expect(document.querySelector(`img[src="${preview}"]`)).toBeTruthy();
  expect(screen.getByText("680m")).toBeTruthy();
  expect(screen.getByText("최고 800m")).toBeTruthy();
  expect(screen.getByText("별 +0")).toBeTruthy();
  expect(screen.getByText("1개 더 모으면 꾸미기 열림")).toBeTruthy();
  expect(screen.queryByText("카드 받기")).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: /다음 게임.*1-2 남산 돈까스/ }));
  fireEvent.click(await screen.findByRole("button", { name: "시작하기" }));
  await screen.findByTitle("1-2 미니게임");
  expect(router.state.location.pathname).toBe(href.tutorial("1-2"));
  router.dispose();
});

it("별 한 개를 받으면 다음 목표와 재도전 동작을 제공한다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "one", { stars: 1, score: 320, unit: "m" });
  const router = await showResult("one");
  expect(screen.getByLabelText("별 1개")).toBeTruthy();
  expect(screen.getByText("별 2개까지 100m 더")).toBeTruthy();
  fireEvent.click(screen.getByText("다시 플레이"));
  await screen.findByTitle("1-1 미니게임");
  expect(router.state.location.pathname).toBe(href.play("1-1"));
  router.dispose();
});

it("실패 시 필요한 기록을 표시하고 같은 게임을 다시 시작한다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "fail", { stars: 0, score: 1, unit: "m" });
  const router = await showResult("fail");
  expect(screen.getByText("이번 기록 1m · 별 0개")).toBeTruthy();
  expect(screen.getByText("별 1개까지 299m 더!")).toBeTruthy();
  expect(screen.queryByText("카드 받기")).toBeNull();
  expect(screen.getByRole("link", { name: "탐사 맵으로" }).getAttribute("href")).toBe(paths.exploration);
  fireEvent.click(screen.getByRole("link", { name: "다시 하기" }));
  await screen.findByTitle("1-1 미니게임");
  expect(router.state.location.pathname).toBe(href.play("1-1"));
  router.dispose();
});

it.each([0, 1])("기록이 다음 목표 이상이면 별 %i개 결과에도 남은 점수 대신 최고 기록을 표시한다", async (stars) => {
  const { finish } = await import("../../progress");
  finish(games[0], "previous", { stars: 2, score: 510, unit: "m" });
  finish(games[0], "mismatch", { stars, score: 500, unit: "m" });
  const router = await showResult("mismatch");
  expect(screen.getByRole("img", { name: `별 ${stars}개` })).toBeTruthy();
  expect(screen.getByText("최고 510m")).toBeTruthy();
  expect(screen.queryByText(/개까지 .* 더/)).toBeNull();
  router.dispose();
});
