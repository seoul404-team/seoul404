// @vitest-environment jsdom
import "./explorationSession";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { gameCopy, games } from "../src/features/games";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(cleanup);

const korean = /[가-힣]/;

// 화면에 보이는 글과 화면 읽기용 이름을 모두 모은다.
function texts() {
  return [...document.querySelectorAll("body *")].flatMap((element) => [
    element.getAttribute("aria-label"), element.getAttribute("alt"), element.getAttribute("title"),
    ...[...element.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent),
  ]).filter((text): text is string => !!text && korean.test(text));
}

async function visit(language: string, cleared: number, pathname: string, state?: unknown) {
  const { createSeoulRoutes } = await import("../src/app/router");
  const { finish, seeStory, useGameStore } = await import("../src/features/progress");
  const { renderHook } = await import("@testing-library/react");
  const { result } = renderHook(useGameStore);
  act(() => {
    result.current.update({ language });
    for (const game of games.slice(0, cleared)) finish(game, game.code, { stars: 2, score: 500, unit: "점" });
    finish(games[cleared], "fail", { stars: 0, score: 1, unit: "칸" });
    for (let chapter = 1; chapter <= 5; chapter++) seeStory("talked", chapter);
  });
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname, state }] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

const screens: [string, number, string, unknown?][] = [
  ["탐사 맵", 4, paths.exploration, { gameId: "2-2" }],
  ["잠긴 게임 안내", 1, paths.exploration, { code: "4-1" }],
  ["잠긴 장소 안내", 1, paths.exploration, { code: "4-1", placeId: "seongsu-25" }],
  ["게임 목록", 4, paths.gameList],
  ["성공 결과", 4, href.result("2-1")],
  ["실패 결과", 4, href.result("fail")],
  ["카드", 4, href.cards("2-1")],
  ["스탬프", 4, href.chapterClear("1")],
  ["아직 못 받은 스탬프", 4, href.chapterClear("3")],
  ["게임 소개", 0, href.tutorial("1-1")],
];

for (const language of ["English", "日本語", "中文"])
  it.each(screens)(`${language}: %s 화면에 한국어가 남지 않는다`, async (_, cleared, pathname, state) => {
    const router = await visit(language, cleared, pathname, state);
    await waitFor(() => expect(document.querySelector("h1, h2")).toBeTruthy());
    expect(texts()).toEqual([]);
    if (pathname === paths.exploration && cleared === 4) {
      fireEvent.click(document.querySelector(".ga-film[aria-disabled=true]")!);
      expect(document.querySelector(".ga-popup [role=status]")).toBeTruthy();
      expect(texts()).toEqual([]);
    }
    router.dispose();
  });

it.each(["English", "日本語", "中文"])("%s: 동네 대사에 한국어가 남지 않는다", async (language) => {
  const { Talk } = await import("../src/features/story");
  const { stories } = await import("../src/features/story/data/stories");
  stories.forEach((lines, i) => {
    const done = vi.fn();
    render(<Talk chapter={i + 1} color={0} language={language} sound={false} onDone={done} />);
    for (let step = 1; step <= lines.length; step++) {
      fireEvent.click(document.querySelector(".st-box")!);
      expect(document.querySelector(".st-box")!.textContent).toContain(`${step} / ${lines.length}`);
      expect(texts()).toEqual([]);
      fireEvent.click(document.querySelector(".st-box")!);
    }
    expect(done).toHaveBeenCalledOnce();
    cleanup();
  });
});

it.each([
  { language: "한국어", label: "컷씬", scenes: ["남산", "드론", "도서관", "숲", "청계천"] },
  { language: "English", label: "Comic", scenes: ["Namsan", "drone", "Library", "forest", "Cheonggyecheon"] },
  { language: "日本語", label: "マンガ", scenes: ["南山", "ドローン", "図書館", "森", "清渓川"] },
  { language: "中文", label: "漫画", scenes: ["南山", "无人机", "图书馆", "森林", "清溪川"] },
])("$language: 모든 챕터에서 컷씬 이름과 설명, 현재 칸 번호를 읽을 수 있다", async ({ language, label, scenes }) => {
  const { ComicStrip } = await import("../src/features/story");
  const now = vi.spyOn(performance, "now");
  try {
    for (const [i, scene] of scenes.entries()) {
      const panels = i === 4 ? 3 : 4;
      const done = vi.fn();
      now.mockReturnValue(0);
      const view = render(<ComicStrip chapter={i + 1} language={language} sound={false} lastHint="back" onDone={done} />);
      expect(screen.getByRole("dialog", { name: label })).toBeTruthy();
      for (let panel = 1; panel <= panels; panel++) {
        const name = new RegExp(`${scene}.* ${panel} / ${panels}$`);
        const page = screen.getByRole("button", { name });
        if (language !== "한국어") expect(texts()).toEqual([]);
        now.mockReturnValue(panel * 1000);
        fireEvent.click(page);
      }
      expect(done).toHaveBeenCalledOnce();
      view.unmount();
    }
  } finally {
    now.mockRestore();
  }
});

it.each(["English", "日本語", "中文"])("%s: 컷씬 아래 안내와 자동 버튼에 한국어가 남지 않는다", async (language) => {
  const { ComicStrip } = await import("../src/features/story");
  const now = vi.spyOn(performance, "now");
  for (const lastHint of ["map", "back", "ending"] as const) {
    render(<ComicStrip chapter={5} language={language} sound={false} lastHint={lastHint} onDone={() => {}} />);
    const hint = () => document.querySelector(".st-comic p")!.textContent!;
    const first = hint();
    for (let step = 1; step < 3; step++) {
      now.mockReturnValue(1e6 * step);
      fireEvent.click(document.querySelector(".st-page")!);
    }
    expect(hint()).not.toBe(first);
    for (const text of [first, hint(), document.querySelector(".st-auto")!.textContent]) expect(text).not.toMatch(korean);
    cleanup();
    now.mockReset();
  }
  now.mockRestore();
});

it("한국어는 원래 문구를 그대로 쓰고, 모든 게임의 안내와 단위가 네 언어로 나온다", () => {
  const original = gameCopy("한국어");
  for (const game of games) {
    expect(original.title(game)).toBe(game.code + " " + game.name);
    expect(original.tip(game)).toBe(game.tip);
    for (const language of ["English", "日本語", "中文"]) {
      const { title, tip, travelTip } = gameCopy(language);
      for (const value of [title(game), tip(game), travelTip(game.code)]) expect(value).not.toMatch(korean);
    }
  }
  expect(["한국어", "English", "日本語", "中文"].map((language) => gameCopy(language).points(1200, "점")))
    .toEqual(["1,200점", "1,200 pts", "1,200点", "1,200分"]);
});
