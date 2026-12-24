// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";
import { games, gameTitle } from "../src/features/games";

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(cleanup);

async function visit(pathname: string, state?: unknown) {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname, state }] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}
const getFog = () => parseFloat(document.querySelector<HTMLElement>(".ga-fog")!.style.height);
const getPoint = (index: number) => screen.getByRole("button", { name: gameTitle(games[index]) });

const setFog = async (value: boolean) => {
  const store = await import("../src/features/progress");
  act(() => store.setFog(value));
};

it("안개를 켜면 남산만, 끄면 16개 게임이 모두 열린다", async () => {
  const router = await visit(paths.exploration);
  const locked = () => games.filter((_, i) => getPoint(i).getAttribute("aria-disabled") === "true");
  expect(locked()).toHaveLength(0);
  expect(document.querySelector(".ga-fog")).toBeNull();
  fireEvent.click(getPoint(6));
  expect(screen.getByText("게임하러 가기").getAttribute("href")).toBe(href.tutorial(games[6].code));

  // 고른 게임이 안개에 덮이면 남산으로 돌아간다.
  fireEvent.click(screen.getByRole("button", { name: "안개", pressed: false }));
  expect(locked()).toEqual(games.filter((game) => game.chapter > 1));
  expect(getPoint(0).getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  const height = getFog();
  fireEvent.click(getPoint(6));
  expect(getPoint(6).getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("status").textContent).toContain(gameTitle(games[6]) + " 단계는 안개에 덮여");
  expect(router.state.location.pathname).toBe(paths.exploration);

  // 남산을 모두 깨도 안개는 그대로이고, 꺼야 열린다.
  const { finish } = await import("../src/features/progress");
  act(() => {
    for (const game of games.slice(0, 3)) finish(game, game.code, { stars: 1, score: 500, unit: "점" });
  });
  expect(getFog()).toBe(height);
  expect(locked()).toHaveLength(13);
  fireEvent.click(screen.getByText("안개 끄기"));
  expect(locked()).toHaveLength(0);
  expect(document.querySelector(".ga-fog")).toBeNull();
  expect(screen.getByText("게임하러 가기").getAttribute("href")).toBe(href.tutorial(games[6].code));
  expect(screen.getByText("3 / 48")).toBeTruthy();
  router.dispose();
});

it("낮밤 버튼은 자동, 낮, 밤 순서로 돌고 화면을 옮겨도 유지된다", async () => {
  const router = await visit(paths.exploration);
  fireEvent.click(screen.getByRole("button", { name: "안개" }));
  const night = () => document.querySelector(".ga-fog")!.hasAttribute("data-night");
  const button = screen.getByRole("button", { name: "맵 시간: 자동" });
  fireEvent.click(button);
  expect(button.textContent).toBe("☀ 낮");
  expect(night()).toBe(false);
  fireEvent.click(button);
  expect(button.textContent).toBe("☾ 밤");
  expect(night()).toBe(true);
  await act(() => router.navigate(paths.gameList));
  await act(() => router.navigate(paths.exploration));
  fireEvent.click(await screen.findByRole("button", { name: "맵 시간: ☾ 밤" }));
  expect(screen.getByRole("button", { name: "맵 시간: 자동" })).toBeTruthy();
  router.dispose();
});

it("열린 지점에는 받은 별만큼 Figma 별을 켜고 잠긴 지점에는 별을 두지 않는다", async () => {
  const { finish } = await import("../src/features/progress");
  finish(games[0], "win", { stars: 2, score: 500, unit: "m" });
  const router = await visit(paths.exploration);
  const stars = (index: number) =>
    [...getPoint(index).querySelectorAll(".ga-stage-stars img")].map((img) => img.getAttribute("src"));
  expect(stars(0)).toEqual(["/v8/stars/star-48.svg", "/v8/stars/star-48.svg", "/v8/stars/empty-48.svg"]);
  expect(stars(6)).toHaveLength(3);
  await setFog(true);
  expect(stars(0)).toHaveLength(3);
  expect(stars(6)).toHaveLength(0);
  router.dispose();
});

it.each([href.tutorial("2-1"), href.play("2-3"), href.play("5-3"), paths.exploration])(
  "안개를 켠 동안 잠긴 주소 또는 선택 상태 %s 로 진입해도 게임 엔진을 실행하지 않는다",
  async (path) => {
    await setFog(true);
    const router = await visit(path, { code: "5-3" });
    expect((await screen.findByRole("status")).textContent).toContain("안개를 끄면 모든 동네가 열려요");
    expect(router.state.location.pathname).toBe(paths.exploration);
    expect(document.querySelector("iframe")).toBeNull();
    expect(screen.queryByText("게임하러 가기")).toBeNull();
    router.dispose();
  },
);

it("안개를 끄면 앞 게임을 깨지 않아도 뒤쪽 게임으로 바로 들어간다", async () => {
  const router = await visit(href.tutorial("5-3"));
  await act(async () => {});
  expect(router.state.location.pathname).toBe(href.tutorial("5-3"));
  router.dispose();
});

it("게임 목록도 안개를 따르고 숨긴 게임은 나오지 않는다", async () => {
  const router = await visit(paths.gameList);
  for (const game of games)
    expect(screen.getByRole("link", { name: new RegExp("^" + gameTitle(game)) }).getAttribute("href")).toBe(href.tutorial(game.code));
  expect(screen.queryByRole("region", { name: "다음 동네" })).toBeNull();
  expect(screen.queryByText(/시장 재료 다듬기|보너스/)).toBeNull();
  await setFog(true);
  expect(screen.getByRole("link", { name: /1-2 남산 돈까스/ })).toBeTruthy();
  expect(screen.queryByText("2-1 시장 카드 뒤집기")).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: "망원동 잠금 해제 방법" }));
  await waitFor(() => expect(screen.getByRole("status").textContent).toContain("2-1 시장 카드 뒤집기"));
  expect(router.state.location).toMatchObject({ pathname: paths.exploration, state: { code: "2-1" } });
  expect(document.querySelector(".ga-explore")?.getAttribute("data-node-id")).toBe("3188:12409");
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  router.dispose();
});

it("챕터를 마치고 나갔다가 돌아와도 다음 이야기를 볼 수 있다", async () => {
  const { finish } = await import("../src/features/progress");
  for (const g of games.filter((g) => g.chapter === 1))
    finish(g, g.code, { stars: 1, score: 500, unit: "점" });
  const router = await visit(paths.gameList);
  fireEvent.click(screen.getByText("다음 이야기 보기"));
  fireEvent.click(await screen.findByRole("link", { name: "망원동 탐사 열기" }));
  await screen.findByRole("button", { name: "2-1 시장 카드 뒤집기", pressed: true });
  router.dispose();
  cleanup();
  vi.resetModules();
  const again = await visit(paths.gameList);
  expect(screen.getByRole("link", { name: /지금 할 차례/ }).getAttribute("href")).toBe(
    href.tutorial("2-1"),
  );
  again.dispose();
});

it("완료하지 않은 이야기와 엔딩으로 직접 들어가도 진행 보상은 나오지 않는다", async () => {
  const router = await visit(href.comic("3"));
  await screen.findByRole("heading", { name: "게임 목록" });
  expect(router.state.location.pathname).toBe(paths.gameList);
  await act(() => router.navigate(paths.ending));
  await screen.findByText("0%");
  expect(router.state.location.pathname).toBe(paths.recovery);
  router.dispose();
});

it("스크롤로 선택한 지점이 화면에서 사라지면 시작 패널이 남지 않는다", async () => {
  const router = await visit(paths.exploration);
  fireEvent.click(getPoint(0));
  const scroll = document.querySelector(".ga-scroll")!;
  Object.defineProperties(scroll, { clientHeight: { value: 932 }, scrollHeight: { value: 3851 } });
  Object.defineProperty(getPoint(0), "offsetTop", { value: 3549 });
  fireEvent.scroll(scroll, { target: { scrollTop: 2750 } });
  expect(screen.getByText("게임하러 가기")).toBeTruthy();
  fireEvent.scroll(scroll, { target: { scrollTop: 1800 } });
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  router.dispose();
});

it("도감의 미획득 카드에서도 안개에 덮인 게임을 우회할 수 없다", async () => {
  localStorage.setItem("seoul404:local-v8:1", JSON.stringify({ gift: true }));
  const router = await visit(paths.collection);
  await setFog(true);
  fireEvent.click(screen.getByRole("button", { name: "2-3 한강 드론쇼 장소 카드 (잠김)" }));
  fireEvent.click(await screen.findByText("잠금 해제 방법 보기"));
  expect((await screen.findByRole("status")).textContent).toContain("2-3 한강 드론쇼");
  expect(router.state.location.pathname).toBe(paths.exploration);
  expect(document.querySelector("iframe")).toBeNull();
  router.dispose();
});

it("안개에 덮인 숨은 명소의 목표 게임을 안내하고 다른 지점 선택 시 안내를 갱신한다", async () => {
  await setFog(true);
  const router = await visit(href.place("gangnam-20"));
  fireEvent.click(await screen.findByText("잠금 해제 방법 보기"));
  const notice = await screen.findByRole("status");
  expect(notice.textContent).toContain("이 장소는 3-2 별마당 책 쌓기에서 별 1개 이상");
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  fireEvent.click(getPoint(6));
  expect(notice.textContent).toContain(gameTitle(games[6]));
  expect(notice.textContent).not.toContain("이 장소는");
  router.dispose();
});

it("5-1 지도에서 도감을 열 수 있다", async () => {
  const router = await visit(paths.exploration);
  expect(document.querySelector(".ga-explore")?.getAttribute("data-node-id")).toBe("3188:12355");
  expect(screen.getByRole("link", { name: "도감" }).getAttribute("href")).toBe(paths.collection);
  router.dispose();
});

it("5-10은 플레이 기록에 따라 스탬프와 별을 표시하고 다음 동네를 구분한다", async () => {
  const { finish, finishComic } = await import("../src/features/progress");
  for (const [index, stars] of [3, 2, 3].entries()) {
    finish(games[index], games[index].code, { stars, score: 5000, unit: "점" });
  }
  finishComic(1);
  finish(games[3], "market", { stars: 2, score: 5000, unit: "점" });
  const router = await visit(paths.exploration);
  fireEvent.click(screen.getByRole("link", { name: "목록" }));
  await screen.findByRole("heading", { name: "게임 목록" });
  expect(screen.getByText("10 / 48")).toBeTruthy();
  expect(screen.getByText("8 / 9")).toBeTruthy();
  expect(screen.getByText("2 / 9")).toBeTruthy();
  expect(screen.getByRole("link", { name: "남산 스탬프 보기" }).getAttribute("href")).toBe(href.chapterClear("1"));
  expect(screen.queryByRole("link", { name: "망원동 스탬프 보기" })).toBeNull();
  expect(screen.getAllByRole("img", { name: /별 [123]개/ })).toHaveLength(4);
  expect(screen.getByRole("link", { current: "step" }).getAttribute("href")).toBe(href.tutorial("2-2"));
  expect(screen.getByText("이어서 하기 · 2-2 한강 라면").getAttribute("href")).toBe(href.tutorial("2-2"));
  expect(screen.queryByRole("link", { name: /잠금 해제 방법/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByRole("link", { name: "목록" });
  expect(router.state.location.pathname).toBe(paths.exploration);
  router.dispose();
});
