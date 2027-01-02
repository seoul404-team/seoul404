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

it("자유 모드 중간 게임은 다음 게임, 나가기, 기지로만 이어진다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  finish(games.find(g => g.code === "2-2")!, "ramen", { stars: 2, score: 3660, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("ramen")] });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText("카드 2장을 받았어요"));
  const next = screen.getByRole("link", { name: "다음 게임 2-3 한강 드론쇼" });
  expect(next.getAttribute("href")).toBe(href.tutorial("2-3"));
  expect([...document.querySelectorAll(".ga-cards footer a")].map((a) => a.textContent)).toEqual([
    "다음 게임 2-3 한강 드론쇼", "나가기", "기지에서 기념품 확인하기",
  ]);
  fireEvent.click(screen.getByText("나가기"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.exploration));
  expect(router.state.location.state.code).toBe("2-2");
  router.dispose();
});

it.each([
  ["1-3", "망원동", "2-1"],
  ["2-3", "강남", "3-1"],
  ["3-3", "성수", "4-1"],
  ["4-3", "을지로", "5-1"],
])("자유 모드 %s 뒤에는 만화를 보고 다음 챕터 %s(으)로 간다", async (code, area, next) => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  finish(games.find(g => g.code === code)!, "end", { stars: 1, score: 9000, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("end")] });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText(/카드 \d장을 받았어요/));
  fireEvent.click(screen.getByText("다음 챕터 " + area));
  // 마지막 칸은 눌러도 넘어가지 않고, 버튼을 눌러야 맵의 다음 동네로 가서 말풍선이 나온다.
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(document.querySelector(".st-page")!);
  expect(router.state.location.pathname).toBe(href.comic(code[0]));
  fireEvent.click(screen.getByText("다음 챕터 " + area));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.exploration));
  expect(router.state.location.state.code).toBe(next);
  expect(await screen.findByRole("dialog", { name: "동네 이야기" })).toBeTruthy();
  router.dispose();
});

it("기지에서 기념품 확인하기는 기념품 칸에서 방금 받은 카드에만 NEW를 붙인다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  const game = games.find(g => g.code === "3-1")!;
  for (const id of ["first", "again"]) finish(game, id, { stars: 1, score: 60, unit: "칸" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("first")] });
  render(<RouterProvider router={router} />);
  const open = async () => {
    fireEvent.click(await screen.findByRole("heading", { name: /카드 \d장/ }));
    fireEvent.click(screen.getByText("기지에서 기념품 확인하기"));
    await waitFor(() => expect(document.querySelector('button[value="신호등"][aria-pressed="true"]')).toBeTruthy());
    return [...document.querySelectorAll<HTMLButtonElement>("button[data-new]")].map((b) => b.value);
  };
  expect(await open()).toEqual([game.place, game.item]);
  const front = () => [...document.querySelectorAll<HTMLButtonElement>("button[value]")].slice(0, 2).map((b) => b.value);
  expect(front()).toEqual([game.place, game.item]);
  // 이미 가진 카드는 다시 깨도 새것으로 표시하지 않지만 맨 앞에는 온다.
  await act(() => router.navigate(href.cards("again")));
  expect(await open()).toEqual([]);
  expect(front()).toEqual([game.place, game.item]);
  router.dispose();
});

it("기념품을 확인하고 저장하거나 닫으면 기지에서 보던 카드 화면으로 이어서 돌아간다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  const game = games.find(g => g.code === "1-1")!;
  finish(game, "won", { stars: 1, score: 300, unit: "m" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("won")] });
  render(<RouterProvider router={router} />);
  for (const leave of ["저장", "취소"]) {
    fireEvent.click(await screen.findByRole("heading", { name: /카드 \d장/ }));
    fireEvent.click(screen.getByText("기지에서 기념품 확인하기"));
    fireEvent.click(await screen.findByLabelText(leave));
    fireEvent.click(await screen.findByRole("link", { name: /게임 이어서 하기.*1-1/ }));
    await screen.findByText(/^다음 게임 1-2/);
    expect(router.state.location.pathname).toBe(href.cards("won"));
  }
  // 그냥 기지를 열면 원래대로 게임하기가 나온다.
  await act(() => router.navigate(paths.base));
  expect(await screen.findByRole("link", { name: /게임하기/ })).toBeTruthy();
  router.dispose();
});

it("게임에서 넘어온 기념품 칸은 방금 받은 것만 체크하고 놓여 있던 것은 누른 뒤에 체크한다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  for (const code of ["1-1", "3-3"]) finish(games.find(g => g.code === code)!, code, { stars: 1, score: 9000, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("1-1")] });
  render(<RouterProvider router={router} />);
  const toBase = async () => {
    fireEvent.click(await screen.findByRole("heading", { name: /카드 \d?장?/ }));
    fireEvent.click(screen.getByText("기지에서 기념품 확인하기"));
    await waitFor(() => expect(router.state.location.pathname).toBe(paths.customize));
    await waitFor(() => expect(checked().length).toBeGreaterThan(0));
  };
  const checked = () => [...document.querySelectorAll<HTMLButtonElement>('button[value][aria-pressed="true"]')].map((b) => b.value);
  const lock = () => document.querySelector<HTMLButtonElement>('button[value="자물쇠"]')!;
  const photo = games.find(g => g.code === "1-1")!.place!;
  await toBase();
  expect(checked()).toEqual([photo, "자물쇠"]);
  fireEvent.click(screen.getByRole("button", { name: "저장" }));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.base));

  await act(() => router.navigate(href.cards("3-3")));
  await toBase();
  expect(checked()).toEqual(["교통카드"]);
  // 표시가 없던 자물쇠를 눌러도 방에서 빠지지 않고 체크되며, 한 번 더 누르면 빠진다.
  fireEvent.click(lock());
  expect(checked()).toEqual(["교통카드", "자물쇠"]);
  fireEvent.click(lock());
  expect(checked()).toEqual(["교통카드"]);
  router.dispose();
});

it("자유 모드에서 완료한 게임은 건너뛰고 아직 안 깬 다음 게임을 권한다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  for (const code of ["1-1", "2-3", "2-2", "5-4"]) {
    finish(games.find(g => g.code === code)!, code, { stars: 1, score: 2500, unit: "점" });
  }
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.cards("2-2")] });
  render(<RouterProvider router={router} />);
  const next = () => screen.findByRole("link", { name: /다음 게임/ });
  expect((await next()).getAttribute("href")).toBe(href.tutorial("3-1"));
  await act(() => router.navigate(href.cards("1-1")));
  expect((await next()).getAttribute("href")).toBe(href.tutorial("1-2"));
  router.dispose();
});

it("자유 모드 엔딩은 처음부터 열려 있고 카드에서는 5-4를 깨거나 모두 깬 뒤에 권한다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [paths.ending] });
  render(<RouterProvider router={router} />);
  await screen.findByText("SKIP");
  act(() => {
    finish(games.find(g => g.code === "5-3")!, "5-3", { stars: 1, score: 9000, unit: "점" });
    finish(games.at(-1)!, "fail", { stars: 0, score: 0, unit: "점" });
  });
  await act(() => router.navigate(href.cards("5-3")));
  expect((await screen.findByRole("link", { name: /다음 게임/ })).getAttribute("href")).toBe(href.tutorial("5-4"));
  // 야장 먹방은 물건 카드만 준다.
  expect(screen.getByText("카드 1장을 받았어요")).toBeTruthy();
  expect(document.querySelector(".ga-pair")?.textContent).toBe("포장마차");
  act(() => { finish(games.at(-1)!, "final", { stars: 1, score: 9000, unit: "점" }); });
  await act(() => router.navigate(href.cards("final")));
  fireEvent.click(await screen.findByText("카드 2장을 받았어요"));
  expect(screen.queryByText("엔딩 보기")).toBeNull();
  fireEvent.click(screen.getByText("서울 데이터 복구하기"));
  // 복구 화면에서 뒤로 가면 보던 카드로 돌아간다.
  await screen.findByText("마지막 이야기 보기");
  expect(router.state.location.pathname).toBe(paths.recovery);
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  fireEvent.click(await screen.findByText("서울 데이터 복구하기"));
  fireEvent.click(await screen.findByText("마지막 이야기 보기"));
  // SKIP은 마지막 칸에서 멈추고, 엔딩은 버튼을 눌러야 나온다.
  fireEvent.click(await screen.findByText("SKIP"));
  expect(screen.queryByText("SKIP")).toBeNull();
  expect(router.state.location.pathname).toBe(href.comic("5"));
  fireEvent.click(document.querySelector(".st-page")!);
  expect(router.state.location.pathname).toBe(href.comic("5"));
  fireEvent.click(screen.getByText("엔딩 보기"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.ending));
  // 다른 게임으로 16개를 채워도 같은 길로 이어진다.
  act(() => {
    for (const game of games.filter(g => !["2-2", "5-3", "5-4"].includes(g.code))) finish(game, game.code, { stars: 1, score: 9000, unit: "점" });
    finish(games.find(g => g.code === "2-2")!, "sixteenth", { stars: 1, score: 9000, unit: "점" });
  });
  await act(() => router.navigate(href.cards("sixteenth")));
  expect((await screen.findByText("서울 데이터 복구하기")).getAttribute("href")).toBe(paths.recovery);
  router.dispose();
});

it("엔딩에서 리캡을 닫거나 뒤로 가면 마무리 화면이 바로 나오고 새로 열면 영상이 재생된다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { setOpenAll } = await import("../src/features/progress");
  setOpenAll(true);
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [paths.exploration, { pathname: paths.ending, state: { fromMap: true } }],
  });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText("SKIP"));
  for (const close of ["button", "history"]) {
    fireEvent.click(await screen.findByText("내 서울 여행 기록 보기"));
    const x = await screen.findByRole("button", { name: "닫기" });
    if (close === "button") fireEvent.click(x);
    else await act(() => router.navigate(-1));
    await screen.findByText("내 서울 여행 기록 보기");
    expect(document.querySelector(".rm-ending[data-returning]")).toBeTruthy();
    expect(document.querySelector(".rm-farewell")).toBeNull();
    expect(router.state.location.state.fromMap).toBe(true);
  }
  await act(() => router.navigate(-1));
  expect(router.state.location.pathname).toBe(paths.exploration);
  await act(() => router.navigate(paths.ending));
  expect(await screen.findByText("SKIP")).toBeTruthy();
  router.dispose();
});

it("자유 모드 재성공은 카드를 다시 연출하고 실패한 판은 차단한다", async () => {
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

it.each([["1-1", "1-2", "1-3"], ["1-3", "1-2", "1-1"]])("탐사 모드는 %s, %s, %s 순서로 깨도 마지막 카드에서 컷씬을 거쳐 망원동으로 이어진다", async (...codes) => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish } = await import("../src/features/progress");
  for (const code of codes) finish(games.find((game) => game.code === code)!, code, { stars: 1, score: 500, unit: "점" });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.result(codes[2])] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByText("카드 받기"));
  // 카드가 나오는 동안 한 번 누르면 바로 다 보인다.
  fireEvent.click(await screen.findByRole("heading", { name: /카드 \d장을 받았어요/ }));
  const story = await screen.findByRole("link", { name: "다음 챕터 망원동" });
  expect(document.querySelectorAll('.ga-cards > [aria-hidden="true"] > i')).toHaveLength(34);
  expect(story.getAttribute("href")).toBe(href.comic("1"));
  const cards = document.querySelectorAll(".ga-pair a");
  expect(cards).toHaveLength(2);
  cards.forEach((card) => expect(card.getAttribute("href")).toBe(paths.collection));
  fireEvent.click(story);
  fireEvent.click(await screen.findByText("SKIP"));
  expect(document.querySelector('.ga-celebrate')).toBeNull();
  fireEvent.click(screen.getByText("다음 챕터 망원동"));
  await screen.findByRole("button", { name: "2-1 시장 카드 뒤집기", pressed: true });
  expect(router.state.location).toMatchObject({ pathname: paths.exploration, search: "", state: { code: "2-1" } });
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
  fireEvent.click(screen.getByText("서울 데이터 복구하기"));
  fireEvent.click(await screen.findByText("마지막 이야기 보기"));
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(await screen.findByText("엔딩 보기"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.ending));
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(screen.getByText("내 서울 여행 기록 보기"));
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
