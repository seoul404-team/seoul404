// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";
import { games, gameTitle } from "../src/features/games";

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  sessionStorage.setItem("seoul404:local-v9:1:mode", "explore");
  history.replaceState(null, "");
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

const setOpenAll = async (value: boolean) => {
  const store = await import("../src/features/progress");
  act(() => store.setOpenAll(value));
};
const saved = () => JSON.parse(localStorage.getItem("seoul404:local-v9:1")!);
const locked = () => games.filter((_, i) => getPoint(i).getAttribute("aria-disabled") === "true");

it("기지의 게임하기에서 탐사 맵과 선택한 게임을 열고 뒤로 두 번이면 기지로 돌아온다", async () => {
  const router = await visit(paths.base);
  const pathsVisited = new Set<string>();
  const errors: unknown[] = [];
  router.subscribe(({ location, errors: failure }) => {
    pathsVisited.add(location.pathname);
    if (failure) errors.push(failure);
  });
  const play = screen.getByRole("link", { name: /게임하기/ });
  expect(play.getAttribute("href")).toBe(paths.exploration);
  fireEvent.click(play);
  fireEvent.click(await screen.findByText("SKIP"));
  expect(router.state.location).toMatchObject({ pathname: paths.exploration, state: { code: "1-1" } });
  expect(getPoint(0).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(getPoint(0));
  fireEvent.click(screen.getByRole("link", { name: "게임하러 가기" }));
  await screen.findByRole("button", { name: "시작하기" });
  expect(router.state.location.pathname).toBe(href.tutorial("1-1"));
  await act(() => router.navigate(-1));
  await screen.findByRole("link", { name: "기지로" });
  expect(router.state.location.pathname).toBe(paths.exploration);
  await act(() => router.navigate(-1));
  await screen.findByRole("link", { name: /게임하기/ });
  expect(router.state.location.pathname).toBe(paths.base);
  expect(pathsVisited).toEqual(new Set([paths.base, paths.exploration, href.tutorial("1-1")]));
  expect(errors).toEqual([]);
  router.dispose();
});

it("탐사 맵에서 게임 목록을 불러오지 못하면 공통 양식으로 재시도를 안내하고 뒤로 갈 수 있다", async () => {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { deferred } = await import("../src/shared/navigation/screen");
  const routes = createSeoulRoutes();
  routes[0].children = routes[0].children?.map(route =>
    route.id === "gameList"
      ? deferred("gameList", async () => { throw new TypeError("Module unavailable"); })
      : route,
  );
  const router = createMemoryRouter(routes, { initialEntries: [paths.base] });
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByRole("link", { name: /게임하기/ }));
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(screen.getByRole("link", { name: "목록" }));
  await screen.findByRole("button", { name: "다시 시도" });
  expect(router.state.location.pathname).toBe(paths.gameList);
  expect(screen.getByRole("heading").textContent).toBe("화면을 불러오지 못했어요");
  expect(screen.queryByText("404")).toBeNull();
  expect(document.querySelector(".app-shell > .viewport .v-missing img")?.getAttribute("src")).toBe("/v8/popo-not-found.png");
  await act(() => router.navigate(-1));
  await screen.findByRole("link", { name: "기지로" });
  await act(() => router.navigate(-1));
  await screen.findByRole("link", { name: /게임하기/ });
  router.dispose();
});

it.each([true, false])("게임 내 나가기로 선택한 지점에 복귀하고 탐사 맵을 중복으로 남기지 않는다 (기지 경유 %s)", async (fromBase) => {
  const router = await visit(fromBase ? paths.base : href.tutorial("1-2"));
  if (fromBase) {
    fireEvent.click(screen.getByRole("link", { name: /게임하기/ }));
    fireEvent.click(await screen.findByText("SKIP"));
    fireEvent.click(getPoint(1));
    fireEvent.click(screen.getByRole("link", { name: "게임하러 가기" }));
  }
  fireEvent.click(await screen.findByRole("button", { name: "시작하기" }));
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-2 미니게임");
  const entry = router.state.location.state;
  const send = (type: string, origin = "null", source = frame.contentWindow, code = "1-2") => {
    window.dispatchEvent(new MessageEvent("message", { source, origin, data: { type, code } }));
  };
  act(() => {
    send("arcade:controls");
    send("arcade:guided");
    send("arcade:playing", "https://example.com");
    send("arcade:playing", "null", null);
    send("arcade:playing", "null", frame.contentWindow, "1-1");
  });
  expect(router.state.location.pathname).toBe(href.tutorial("1-2"));
  expect(saved().guided).toContain("1-2");
  const documentBefore = frame.srcdoc;
  act(() => send("arcade:playing"));
  await waitFor(() => expect(router.state.location.pathname).toBe(href.play("1-2")));
  expect(router.state.historyAction).toBe("REPLACE");
  expect(router.state.location.state).toEqual(entry);
  expect(screen.getByTitle("1-2 미니게임")).toBe(frame);
  expect(frame.srcdoc).toBe(documentBefore);
  const key = router.state.location.key;
  act(() => send("arcade:playing"));
  expect(router.state.location.key).toBe(key);
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow, origin: "null", data: { type: "arcade:exit", code: "1-2" },
    }));
  });
  await screen.findByRole("link", { name: "기지로" });
  expect(router.state.location.pathname).toBe(paths.exploration);
  expect(getPoint(1).getAttribute("aria-pressed")).toBe("true");
  if (fromBase) {
    await act(() => router.navigate(-1));
    await screen.findByRole("link", { name: /게임하기/ });
    expect(router.state.location.pathname).toBe(paths.base);
  }
  router.dispose();
});

it("처음에는 남산만 열리고, 남산을 모두 깨면 망원동 안개가 걷힌다", async () => {
  const router = await visit(paths.exploration);
  expect(locked()).toEqual(games.filter((game) => game.chapter > 1));
  const height = getFog();
  fireEvent.click(getPoint(6));
  expect(getPoint(6).getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("status").textContent).toContain(gameTitle(games[6]) + " 단계는 안개에 덮여");
  expect(screen.getByRole("status").textContent).toContain("망원동까지 모두 깨면");
  fireEvent.click(screen.getByText("지금 할 게임 보기"));
  expect(screen.getByText("게임하러 가기").getAttribute("href")).toBe(href.tutorial("1-1"));

  const { finish } = await import("../src/features/progress");
  act(() => {
    for (const game of games.slice(0, 3)) finish(game, game.code, { stars: 1, score: 500, unit: "점" });
  });
  expect(getFog()).toBeLessThan(height);
  expect(locked()).toEqual(games.filter((game) => game.chapter > 2));
  router.dispose();
});

it("PC 새 세션은 자유 모드로 시작하고 같은 탭을 다시 열면 선택한 탐사 모드를 유지한다", async () => {
  sessionStorage.clear();
  const first = await visit(paths.exploration);
  expect(locked()).toHaveLength(0);
  fireEvent.click(screen.getByRole("switch", { name: "자유 모드", checked: true }));
  expect(locked()).toHaveLength(13);
  cleanup();
  first.dispose();

  vi.resetModules();
  const reloaded = await visit(paths.exploration);
  expect(screen.getByRole("switch", { name: "자유 모드", checked: false })).toBeTruthy();
  expect(locked()).toHaveLength(13);
  reloaded.dispose();
});

it("자유 모드를 켜면 모두 열리고, 끄면 저장한 기록 그대로 돌아온다", async () => {
  const { finish, useGameStore } = await import("../src/features/progress");
  finish(games[0], "mine", { stars: 2, score: 500, unit: "m" });
  const router = await visit(paths.exploration);
  const before = saved();
  const toggle = screen.getByRole("switch", { name: "자유 모드", checked: false });
  fireEvent.click(getPoint(6));
  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-checked")).toBe("true");
  expect(locked()).toHaveLength(0);
  expect(document.querySelector(".ga-fog")).toBeNull();
  expect(screen.getByText("48 / 48")).toBeTruthy();
  expect(screen.getByText("게임하러 가기").getAttribute("href")).toBe(href.tutorial(games[6].code));

  // 자유 모드 기록은 별도로 저장하고 설정만 공유한다.
  let store!: ReturnType<typeof useGameStore>;
  function Probe() { store = useGameStore(); return null; }
  render(<Probe />);
  act(() => { finish(games[15], "demo", { stars: 1, score: 1, unit: "점" }); });
  expect(store.state.runs[0].id).toBe("demo");
  act(() => store.update({ sound: false, equipped: ["드론"] }));
  expect(saved()).toEqual({ ...before, sound: false });

  await act(() => router.navigate(href.result("demo")));
  fireEvent.click(screen.getByRole("switch"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.exploration));
  expect(await screen.findByText("2 / 48")).toBeTruthy();
  expect(locked()).toHaveLength(13);
  expect(store.state.runs.map((run) => run.id)).toEqual(["mine"]);
  expect(saved()).toEqual({ ...before, sound: false });
  router.dispose();
});

it("맵에서 자유 모드를 끄면 고른 게임도 열린 동네로 돌아온다", async () => {
  await setOpenAll(true);
  const router = await visit(paths.exploration, { code: "5-4" });
  expect(getPoint(15).getAttribute("aria-pressed")).toBe("true");
  await setOpenAll(false);
  expect(getPoint(0).getAttribute("aria-pressed")).toBe("true");
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  router.dispose();
});

it("낮밤 버튼은 자동, 낮, 밤 순서로 돌고 화면을 옮겨도 유지된다", async () => {
  const router = await visit(paths.exploration);
  const night = () => document.querySelector(".ga-fog")!.hasAttribute("data-night");
  const button = screen.getByRole("button", { name: "맵 시간: 자동" });
  fireEvent.click(button);
  expect(button.textContent).toBe("낮");
  expect(night()).toBe(false);
  fireEvent.click(button);
  expect(button.textContent).toBe("밤");
  expect(night()).toBe(true);
  await act(() => router.navigate(paths.gameList));
  await act(() => router.navigate(paths.exploration));
  fireEvent.click(await screen.findByRole("button", { name: "맵 시간: 밤" }));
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
  expect(stars(6)).toHaveLength(0);
  router.dispose();
});

it.each([href.tutorial("2-1"), href.play("2-3"), href.play("5-4"), paths.exploration])(
  "안개에 덮인 주소 또는 선택 상태 %s 로 진입해도 게임 엔진을 실행하지 않는다",
  async (path) => {
    const router = await visit(path, { code: "5-4" });
    expect((await screen.findByRole("status")).textContent).toContain("까지 모두 깨면 안개가 걷혀요");
    expect(router.state.location.pathname).toBe(paths.exploration);
    expect(document.querySelector("iframe")).toBeNull();
    expect(screen.queryByText("게임하러 가기")).toBeNull();
    router.dispose();
  },
);

it("자유 모드를 켜면 앞 게임을 깨지 않아도 뒤쪽 게임으로 바로 들어간다", async () => {
  await setOpenAll(true);
  const router = await visit(href.tutorial("5-4"));
  await act(async () => {});
  expect(router.state.location.pathname).toBe(href.tutorial("5-4"));
  router.dispose();
});

it("게임 목록도 안개를 따르고 숨긴 게임은 나오지 않는다", async () => {
  await setOpenAll(true);
  const router = await visit(paths.gameList);
  for (const game of games)
    expect(screen.getByRole("link", { name: new RegExp("^" + gameTitle(game)) }).getAttribute("href")).toBe(href.tutorial(game.code));
  expect(screen.queryByRole("region", { name: "다음 동네" })).toBeNull();
  await setOpenAll(false);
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
  fireEvent.click(await screen.findByText("SKIP"));
  fireEvent.click(screen.getByText("다음 게임 2-1 시장 카드 뒤집기"));
  await screen.findByRole("button", { name: "시작하기" });
  expect(router.state.location.pathname).toBe(href.tutorial("2-1"));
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
  await screen.findByText("%", { selector: "strong span" });
  expect(document.querySelector(".rm-recovery > strong")?.textContent).toBe("0%");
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

it.each(["잠긴 게임", "잠긴 엔딩"])("%s 안내는 지점이 보일 때 유지하고 화면 밖 이동이나 Esc로 닫는다", async (kind) => {
  const router = await visit(paths.exploration);
  fireEvent.click(screen.getByText("SKIP"));
  const anchor = kind === "잠긴 게임" ? getPoint(15) : screen.getByRole("button", { name: /엔딩까지/ });
  const scroll = document.querySelector(".ga-scroll")!;
  Object.defineProperties(scroll, { clientHeight: { value: 812 }, scrollHeight: { value: 3600 } });
  Object.defineProperty(anchor, "offsetTop", { value: 450 });
  fireEvent.click(anchor);
  fireEvent.scroll(scroll, { target: { scrollTop: 40 } });
  expect(screen.getByRole("status")).toBeTruthy();
  fireEvent.scroll(scroll, { target: { scrollTop: 950 } });
  expect(screen.queryByRole("status")).toBeNull();
  fireEvent.click(anchor);
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("status")).toBeNull();
  router.dispose();
});

it("스크롤한 동네의 목록을 열고 뒤로 오면 같은 맵 위치를 복원한다", async () => {
  const previous = history.state;
  const router = await visit(paths.exploration);
  try {
    fireEvent.click(screen.getByText("SKIP"));
    const scroll = document.querySelector(".ga-scroll")!;
    Object.defineProperties(scroll, { clientHeight: { value: 812 }, scrollHeight: { value: 3600 } });
    fireEvent.scroll(scroll, { target: { scrollTop: 210 } });
    const heading = screen.getByRole("heading").textContent;
    fireEvent.click(screen.getByRole("link", { name: "목록" }));
    await screen.findByRole("heading", { name: "게임 목록" });
    expect(router.state.location.state?.chapter).toBe(5);
    fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
    await screen.findByRole("link", { name: "목록" });
    expect(document.querySelector(".ga-scroll")?.scrollTop).toBe(210);
    expect(screen.getByRole("heading").textContent).toBe(heading);
  } finally {
    history.replaceState(previous, "");
    router.dispose();
  }
});

it("도감의 미획득 카드에서도 안개에 덮인 게임을 우회할 수 없다", async () => {
  localStorage.setItem("seoul404:local-v9:1", JSON.stringify({ gift: true }));
  const router = await visit(paths.collection);
  fireEvent.click(screen.getByRole("button", { name: "2-3 한강 드론쇼 장소 카드 (잠김)" }));
  fireEvent.click(await screen.findByText("잠금 해제 방법 보기"));
  expect((await screen.findByRole("status")).textContent).toContain("2-3 한강 드론쇼");
  expect(router.state.location.pathname).toBe(paths.exploration);
  expect(document.querySelector("iframe")).toBeNull();
  router.dispose();
});

it("안개에 덮인 숨은 명소의 목표 게임을 안내하고 다른 지점 선택 시 안내를 갱신한다", async () => {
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
  // 스탬프는 표시만 하고 데이터 복구율로 보내지 않는다.
  expect(screen.getByRole("img", { name: "남산 스탬프" }).closest("a")).toBeNull();
  expect(screen.queryByRole("img", { name: "망원동 스탬프" })).toBeNull();
  expect(screen.getAllByRole("img", { name: /별 [123]개/ })).toHaveLength(4);
  expect(screen.getByRole("link", { current: "step" }).getAttribute("href")).toBe(href.tutorial("2-2"));
  expect(screen.getByText("이어서 하기 · 2-2 한강 라면").getAttribute("href")).toBe(href.tutorial("2-2"));
  expect(screen.getAllByRole("link", { name: /잠금 해제 방법/ })).toHaveLength(3);
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByRole("link", { name: "목록" });
  expect(router.state.location.pathname).toBe(paths.exploration);
  router.dispose();
});

it("동네에 처음 도착하면 대사가 한 번만 자동으로 나오고 말풍선으로 다시 본다", async () => {
  const router = await visit(paths.exploration);
  expect(screen.getByRole("heading", { name: "남산" })).toBeTruthy();
  const talk = screen.getByRole("dialog", { name: "동네 이야기" });
  const box = () => screen.getByRole("button", { name: /^포포: / });
  expect(box().getAttribute("aria-label")).toBe("포포: 으앗! 여기는 어디지?");
  // 첫 번째 누름은 문장을 다 보여주고, 두 번째 누름이 다음 대사로 넘긴다.
  fireEvent.click(box());
  expect(talk.textContent).toContain("1 / 10");
  expect(box().textContent).toContain("으앗! 여기는 어디지?");
  fireEvent.click(box());
  expect(talk.textContent).toContain("2 / 10");
  fireEvent.click(screen.getByText("SKIP"));
  expect(screen.queryByRole("dialog")).toBeNull();
  router.dispose();
  cleanup();
  vi.resetModules();
  const again = await visit(paths.exploration);
  expect(screen.queryByRole("dialog")).toBeNull();
  await setOpenAll(true);
  fireEvent.click(screen.getByRole("button", { name: "을지로 대사 보기" }));
  expect(screen.getByRole("dialog").textContent).toContain("1 / ");
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  await setOpenAll(false);
  expect(screen.queryByRole("button", { name: "을지로 대사 보기" })).toBeNull();
  expect(screen.getByRole("button", { name: "남산 컷씬 보기" })).toBeTruthy();
  again.dispose();
});

it("맵에서 본 컷씬은 칸을 모두 넘기면 맵으로 돌아오고 진행은 바뀌지 않는다", async () => {
  const router = await visit(paths.exploration);
  fireEvent.click(screen.getByText("SKIP"));
  fireEvent.click(screen.getByRole("button", { name: "남산 컷씬 보기" }));
  const now = vi.spyOn(performance, "now");
  const start = performance.now();
  for (const step of [1, 2, 3, 4]) {
    now.mockReturnValue(start + step * 1000);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(step + " / 4$") }));
  }
  now.mockRestore();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(router.state.location.pathname).toBe(paths.exploration);
  expect(saved()).toMatchObject({ talked: [1], watched: [1] });
  expect(saved().viewedChapters ?? []).toEqual([]);
  router.dispose();
});

it("맵에서 인트로를 다시 보고 돌아오며, 엔딩은 모두 깬 뒤에 열린다", async () => {
  const router = await visit(paths.exploration);
  const isNew = (name: RegExp) => screen.getByRole("button", { name }).hasAttribute("data-new");
  expect(isNew(/인트로/)).toBe(true);
  expect(isNew(/엔딩까지 16개/)).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: /엔딩/ }));
  expect(screen.getByText("게임 16개를 모두 깨면 엔딩을 볼 수 있어요.")).toBeTruthy();
  expect(router.state.location.pathname).toBe(paths.exploration);
  fireEvent.click(screen.getByRole("button", { name: /인트로/ }));
  fireEvent.ended(await screen.findByLabelText("서울에 도착한 포포"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.exploration));
  await screen.findByRole("button", { name: /인트로/ });
  expect(isNew(/인트로/)).toBe(false);
  expect(saved().films).toEqual(["intro"]);
  await setOpenAll(true);
  expect(isNew(/엔딩/)).toBe(true);
  fireEvent.click(await screen.findByRole("button", { name: /엔딩/ }));
  fireEvent.ended(await screen.findByLabelText("우주선에 돌아온 포포"));
  expect(screen.getByRole("link", { name: "맵으로" }).getAttribute("href")).toBe(paths.exploration);
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: /엔딩/ });
  expect(router.state.location.pathname).toBe(paths.exploration);
  await setOpenAll(false);
  router.dispose();
});

it("자유 모드에서도 기지 포포는 프로필에서 선택한 색을 유지한다", async () => {
  localStorage.setItem("seoul404:local-v9:1", JSON.stringify({ color: 2, onboarded: true, gift: true }));
  const router = await visit(paths.base);
  await setOpenAll(true);
  expect(document.querySelector(".rm-popo-neutral")?.closest("svg")?.getAttribute("color")).toBe("#ff3ba7");
  await setOpenAll(false);
  expect(document.querySelector(".rm-popo-neutral")?.closest("svg")?.getAttribute("color")).toBe("#ff3ba7");
  router.dispose();
});
