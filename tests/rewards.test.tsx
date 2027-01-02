// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { games } from "../src/features/games";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem("seoul404:local-v9:1:mode", "explore");
  vi.resetModules();
});
afterEach(cleanup);

it("자유 모드 재성공은 카드와 스탬프를 다시 연출하고 실패한 판은 차단한다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  const game = games.find(g => g.code === "3-3")!;
  finish(game, "miss", { stars: 0, score: 0, unit: "점" });
  for (const id of ["first", "repeat"]) finish(game, id, { stars: 1, score: 500, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.result("repeat")] });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText("카드 보기"));
  fireEvent.click(await screen.findByRole("heading", { name: "보상 카드 1장" }));
  expect(document.querySelectorAll(".ga-pair a")).toHaveLength(1);
  fireEvent.click(await screen.findByText("스탬프 보기"));
  await waitFor(() => expect(document.querySelector(".ga-clear")).toBeTruthy());
  expect(document.querySelector(".ga-rate")?.textContent).toBe("100%");
  await act(() => router.navigate(href.cards("miss")));
  expect(document.querySelector(".ga-cards")).toBeNull();
  router.dispose();
});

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
  // 카드가 나오는 동안 한 번 누르면 바로 다 보인다.
  fireEvent.click(await screen.findByRole("heading", { name: /카드 \d장을 받았어요/ }));
  fireEvent.click(await screen.findByText("숨은 명소가 열렸어요!"));
  expect((await screen.findByLabelText("새로 열린 명소", {}, { timeout: 3000 })).textContent).toContain(opened);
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
  // 카드가 나오는 동안 한 번 누르면 바로 다 보인다.
  fireEvent.click(await screen.findByRole("heading", { name: /카드 \d장을 받았어요/ }));
  const stamp = await screen.findByText("스탬프 받기");
  expect(document.querySelectorAll('.ga-cards > [aria-hidden="true"] > i')).toHaveLength(34);
  expect(stamp.getAttribute("href")).toBe(href.chapterClear("1"));
  const cards = document.querySelectorAll(".ga-pair a");
  expect(cards).toHaveLength(2);
  cards.forEach((card) => expect(card.getAttribute("href")).toBe(paths.collection));
  fireEvent.click(stamp);
  // 복구가 끝나기 전에는 이전 퍼센트를 보여주고, 화면을 누르면 끝으로 넘어간다.
  const title = await screen.findByRole("heading", { name: "남산 스탬프를 받았어요!" });
  expect(document.querySelector(".ga-rate")?.textContent).toBe("13%");
  fireEvent.click(screen.getByRole("img", { name: "챕터 스탬프 1 / 5" }));
  expect(title.textContent).toBe("남산 스탬프를 받았어요!");
  // 색종이는 카드 화면에서만 터진다.
  expect(document.querySelector('.ga-clear > [aria-hidden="true"] > i')).toBeNull();
  expect(router.state.location.pathname).toBe(href.chapterClear("1"));
  expect(document.querySelector(".ga-rate")?.textContent).toBe("19%");
  expect(screen.getByRole("img", { name: "챕터 스탬프 1 / 5" }).parentElement?.dataset.lit).toBe("1");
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

it.each(["01", "1.0", "1e0", "0x1", "+1", "%201", "0", "6"])("잘못된 챕터 %s로는 도장과 컷씬을 열 수 없다", async (id) => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  for (const game of games.filter((game) => game.chapter === 1)) {
    finish(game, game.code, { stars: 1, score: 500, unit: "점" });
  }
  for (const page of ["clear", "comic"]) {
    const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [`/chapters/${id}/${page}`] });
    const view = render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { name: "해당 정보를 찾을 수 없어요" });
    expect(screen.getByRole("link").getAttribute("href")).toBe(paths.discover);
    view.unmount();
    router.dispose();
  }
});

it("획득하지 않은 스탬프에는 컨페티를 표시하지 않는다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.chapterClear("1")] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  expect(await screen.findByText("게임 목록 보기")).toBeTruthy();
  // 바로 열어 돌아갈 곳이 없으면 게임 목록으로 간다.
  const back = screen.getByRole("button", { name: "뒤로" });
  expect(document.querySelector('.ga-clear > [aria-hidden="true"] > i')).toBeNull();
  fireEvent.click(back);
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.gameList));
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
  fireEvent.click(screen.getByText("카드 2장을 받았어요"));
  fireEvent.click(screen.getByText("스탬프 받기"));
  expect(await screen.findByRole("heading", { name: "을지로 스탬프를 받았어요!" })).toBeTruthy();
  fireEvent.click(screen.getByText("다음 이야기 보기"));
  fireEvent.click(await screen.findByText("SKIP"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.ending));
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(screen.getByText("내 기록 돌아보기"));
  await screen.findByText(/포포가 상자 하나를/);
  expect(router.state.location.pathname).toBe(paths.recap);
  router.dispose();
});

it("망원동 2-1에서 받은 장소 카드와 새로 열린 숨은 명소 안내가 같은 곳을 가리킨다", async () => {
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
  expect(await screen.findByRole("link", { name: "알맹상점 망원점 장소 카드 도감에서 보기" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "호떡 쿠션 물건 카드 도감에서 보기" })).toBeTruthy();
  fireEvent.click(screen.getByText("카드 2장을 받았어요"));
  fireEvent.click(screen.getByRole("link", { name: /숨은 명소가 열렸어요!/ }));
  expect((await screen.findByLabelText("새로 열린 명소", {}, { timeout: 3000 })).textContent).toContain("알맹상점 망원점");
  expect(router.state.location).toMatchObject({
    pathname: paths.discover,
    state: { focus: "mangwon-24", area: "mangwon", reveal: true },
  });
  // 닫아도 멀리 돌아가지 않고 방금 열린 동네에 머문다.
  fireEvent.click(screen.getByRole("button", { name: "지도로 돌아가기" }));
  await waitFor(() => expect(router.state.location.state).toMatchObject({ area: "mangwon", reveal: false }));
  expect((await screen.findByLabelText("추천 장소")).textContent).toContain("망원동");
  router.dispose();
});

it("받은 장소 카드가 지도로 들어가는 동안 누르면 바로 열린 명소를 보여 준다", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  finish(games[0], "scene", { stars: 1, score: 300, unit: "m" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("scene")] });
  render(<RouterProvider router={router} />);
  await act(() => router.navigate(paths.discover, { state: { focus: "jamdubong", area: "namsan", reveal: true } }));
  const scene = await waitFor(() => {
    const found = document.querySelector(".sm-unlock");
    expect(found).toBeTruthy();
    return found!;
  });
  expect(screen.queryByLabelText("새로 열린 명소")).toBeNull();
  fireEvent.click(scene);
  expect((await screen.findByLabelText("새로 열린 명소", {}, { timeout: 3000 })).textContent).toContain("잠두봉 포토아일랜드");
  expect(document.querySelector(".sm-unlock")).toBeNull();
  router.dispose();
  vi.unstubAllGlobals();
});

it("가운데 동네가 비어 있어도 기판은 끝낸 동네를, 기지의 별은 끝낸 수만큼 켠다", async () => {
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
  const board = await screen.findByRole("img", { name: "챕터 스탬프 3 / 5" });
  expect(board.parentElement?.dataset.lit).toBe("1 2 4");
  // 게임 목록에서 다시 보러 왔을 때는 새로 받았다고 하지 않는다.
  expect(screen.getByRole("heading", { name: "성수 스탬프" })).toBeTruthy();
  expect(screen.queryByText("성수 스탬프를 받았어요!")).toBeNull();
  expect(document.querySelector('.ga-clear > [aria-hidden="true"] > i')).toBeNull();
  await router.navigate(paths.base);
  expect(lit(await screen.findByRole("img", { name: "챕터 완료 3 / 5" }))).toEqual([true, true, true, false, false]);
  router.dispose();
});

it("카드를 나눠 주는 동안 누르면 다른 화면으로 가지 않고 카드를 바로 다 보여준다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  finish(games[0], "first", { stars: 1, score: 500, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("first")] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  const next = await screen.findByRole("link", { name: /다음 게임/ });
  const screenOf = () => document.querySelector<HTMLElement>(".ga-cards")!;
  expect(screenOf().dataset.step).toBe("deal");
  expect(document.querySelector('.ga-back-face')).toBeTruthy();
  fireEvent.click(next);
  expect(router.state.location.pathname).toBe(href.cards("first"));
  expect(screenOf().dataset.step).toBe("done");
  expect(document.querySelector('.ga-back-face')).toBeNull();
  fireEvent.click(next);
  await waitFor(() => expect(router.state.location.pathname).not.toBe(href.cards("first")));
  router.dispose();
});
