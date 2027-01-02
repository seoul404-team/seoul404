// @vitest-environment jsdom
import "../../../../tests/explorationSession";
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
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function showResult(id: string, preview?: string) {
  const { createSeoulRoutes } = await import("../../../app/router");
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [{ pathname: href.result(id), state: { preview } }],
  });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

it("첫 성공은 카드로 연결하고 꾸미기 아이템이 열리면 먼저 알린다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "tower", { stars: 2, score: 420, unit: "m" });
  finish(games[1], "katsu", { stars: 3, score: 9000, unit: "점" });
  const router = await showResult("katsu");
  fireEvent.click(await screen.findByText("옷장에 넣고 게임 이어가기"));
  expect(screen.getByText("9,000점")).toBeTruthy();
  expect(screen.getByText("별을 다 모았어요!")).toBeTruthy();
  for (const goal of ["3,000점", "4,200점", "6,600점"]) expect(screen.getByText(goal)).toBeTruthy();
  expect(screen.getByText("남산 돈까스는 접시만큼 커서 유명해요.")).toBeTruthy();
  fireEvent.click(screen.getByText("카드 받기"));
  await screen.findByText("돈까스 접시");
  expect(router.state.location.pathname).toBe(href.cards("katsu"));
  router.dispose();
});

it("재도전은 이번 기록을 표시하고 카드 중복 없이 다음 게임으로 이어진다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "best", { stars: 3, score: 800, unit: "m" });
  finish(games[0], "rerun", { stars: 3, score: 680, unit: "m" });
  const preview = "data:image/webp;base64,AAAA";
  const router = await showResult("rerun", preview);
  expect(document.querySelector(`img[src="${preview}"]`)).toBeTruthy();
  expect(screen.getByRole("link", { name: "탐사 맵으로" }).getAttribute("href")).toBe(paths.exploration);
  expect(screen.getByText("680m")).toBeTruthy();
  expect(screen.getByText("별을 다 모았어요!")).toBeTruthy();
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
  expect(screen.getByText("100m 더 가면 별 2개!")).toBeTruthy();
  fireEvent.click(screen.getByText("다시 플레이"));
  await screen.findByTitle("1-1 미니게임");
  expect(router.state.location.pathname).toBe(href.play("1-1"));
  router.dispose();
});

it("실패 화면 하단 나가기는 플레이한 게임의 탐사 맵으로 돌아간다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "exit", { stars: 0, score: 1, unit: "m" });
  const router = await showResult("exit");
  fireEvent.click(screen.getByRole("link", { name: "나가기" }));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.exploration));
  expect(router.state.location.state.code).toBe("1-1");
  router.dispose();
});

it("실패 시 필요한 기록을 표시하고 같은 게임을 다시 시작한다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "fail", { stars: 0, score: 1, unit: "m" });
  const router = await showResult("fail");
  expect(screen.getByLabelText("이번 기록 1m")).toBeTruthy();
  expect(screen.getByText("299m 더 가면 별 1개!")).toBeTruthy();
  expect(screen.queryByText("카드 받기")).toBeNull();
  expect(screen.queryByRole("link", { name: "탐사 맵으로" })).toBeNull();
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
  expect(screen.queryByText(/더 가면/)).toBeNull();
  router.dispose();
});

it("기존 점수 표시와 공유 내용에 이번 판 기록만 사용한다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "high", { stars: 3, score: 800, unit: "m" });
  finish(games[0], "share", { stars: 1, score: 320, unit: "m" });
  const router = await showResult("share");
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });
  expect(screen.queryByText("내 점수")).toBeNull();
  expect(screen.getByLabelText("이번 기록 320m").textContent).toBe("320m");
  fireEvent.click(screen.getByRole("button", { name: "공유하기" }));
  expect(share).toHaveBeenCalledWith({ text: "SEOUL404 · 1-1 끝없는 남산\n내 점수 320m · 별 1개" });
  router.dispose();
});

it("실패 시 공유를 취소하면 복사하지 않고, 공유가 지원되지 않을 때는 복사한다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "cancel", { stars: 0, score: 0, unit: "m" });
  const router = await showResult("cancel");
  const share = vi.fn().mockRejectedValue(new DOMException("Cancel", "AbortError"));
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share, clipboard: { writeText } });
  const button = screen.getByRole("button", { name: "공유하기" }) as HTMLButtonElement;
  fireEvent.click(button);
  await waitFor(() => expect(button.disabled).toBe(false));
  expect(writeText).not.toHaveBeenCalled();
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  fireEvent.click(button);
  await screen.findByText("복사했어요");
  expect(writeText).toHaveBeenCalledWith("SEOUL404 · 1-1 끝없는 남산\n내 점수 0m · 별 0개");
  router.dispose();
});

it("클리어 화면에 글자로 표시된 나가기를 누르면 탐사 맵으로 돌아간다", async () => {
  const { finish } = await import("../../progress");
  finish(games[0], "won", { stars: 1, score: 320, unit: "m" });
  const router = await showResult("won");
  const quit = await screen.findByRole("link", { name: "나가기" });
  const actions = quit.closest("footer")!;
  expect(actions.children[0].getAttribute("href")).toBe(href.cards("won"));
  expect(actions.children[1]).toBe(quit);
  expect(actions.children[2].textContent).toBe("다시 플레이");
  fireEvent.click(quit);
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.exploration));
  expect(router.state.location.state.code).toBe("1-1");
  router.dispose();
});
