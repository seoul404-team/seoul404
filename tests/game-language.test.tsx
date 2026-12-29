// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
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
  // PC에서 앱 화면 바깥에 붙는 보기 모드 스위치는 뺀다.
  return [...document.querySelectorAll("body *:not(.unlock-toggle, .unlock-toggle *)")].flatMap((element) => [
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
