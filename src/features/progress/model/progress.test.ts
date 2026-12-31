// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { games } from "../../games";
import { initialState, opensEverything, progress, recordRun, viewChapter } from "./progress";

it.each([
  ["설치 앱", { standalone: true }, false, true],
  ["독립 실행 PWA", {}, true, true],
  ["아이폰 브라우저", { userAgent: "iPhone Safari" }, false, true],
  ["안드로이드 브라우저", { userAgent: "Android Chrome" }, false, true],
  ["모바일 브라우저 힌트", { userAgentData: { mobile: true } }, false, true],
  ["데스크톱 모드 iPad", { platform: "MacIntel", maxTouchPoints: 5 }, false, true],
  ["일반 PC", { platform: "MacIntel", maxTouchPoints: 0 }, false, false],
] as const)("%s에서 기본 포인터가 터치가 아닌 경우의 해금 조건", (_, device, installed, expected) => {
  vi.stubGlobal("navigator", device);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: installed && q === "(display-mode: standalone)" }));
  try {
    const unlocked = opensEverything();
    expect(unlocked).toBe(expected);
    const status = progress(initialState("포포"), unlocked);
    expect(status.canPlay("5-4")).toBe(expected);
    expect(status.opened("5-4", 3)).toBe(expected);
    expect(status).toMatchObject({ stars: 0, completed: 0, stamps: [] });
  } finally {
    vi.unstubAllGlobals();
  }
});

it("첫 실패를 시도 횟수에만 반영하고 첫 성공에 보상을 기록한다", () => {
  const game = games[0];
  const failed = recordRun(initialState(), game, "a", { stars: 0, score: 120, unit: "m" });
  expect(progress(failed)).toMatchObject({ completed: 0, stars: 0, stamps: [], next: "1-1" });
  expect(failed.runs[0]).toMatchObject({ first: false, delta: 0 });
  const won = recordRun(failed, game, "b", { stars: 2, score: 420, unit: "m" });
  expect(won.plays[game.code]).toBe(2);
  expect(won.runs[0]).toMatchObject({ first: true, delta: 2, total: 2, record: true });
  expect(progress(won)).toMatchObject({ completed: 1, next: "1-2" });
});

it("같은 요청은 한 번만 처리하고 재도전에서는 최고 별의 증가분만 반영한다", () => {
  const game = games[0];
  const result = { stars: 2, score: 450, unit: "m" };
  let state = recordRun(initialState(), game, "a", result);
  expect(recordRun(state, game, "a", result)).toBe(state);
  state = recordRun(state, game, "b", { ...result, stars: 1, score: 300 });
  expect(state.highs[game.code]).toBe(450);
  expect(state.runs[0]).toMatchObject({ delta: 0, total: 2, first: false, record: false });
  state = recordRun(state, game, "c", { ...result, stars: 3, score: 660 });
  expect(state.runs[0]).toMatchObject({ delta: 1, total: 3, first: false, record: true });
  expect(progress(state)).toMatchObject({ completed: 1, stars: 3 });
});

it("남산 세 게임을 모두 성공한 시점에만 첫 도장을 발급한다", () => {
  const chapter = games.filter((game) => game.chapter === 1);
  expect(chapter).toHaveLength(3);
  const scores = [300, 3000, 350];
  const units = ["m", "점", "m"];
  let state = initialState();
  chapter.forEach((game, i) => {
    state = recordRun(state, game, game.code, { stars: 1, score: scores[i], unit: units[i] });
    expect(state.runs[0].chapterClear).toBe(i === 2);
    expect(progress(state).stamps).toEqual(i === 2 ? [1] : []);
  });
  state = recordRun(state, chapter[0], "replay", { stars: 2, score: 420, unit: "m" });
  expect(state.runs[0].chapterClear).toBe(false);
  expect(progress(state).stamps).toEqual([1]);
});

it("게임 16개는 정한 순서대로 도장 5개, 엔딩, 최대 별 48개를 만든다", () => {
  expect(games.map((game) => game.code)).toEqual([
    "1-1", "1-2", "1-3", "2-1", "2-2", "2-3", "3-1", "3-2", "3-3", "4-1", "4-2", "4-3", "5-1", "5-2", "5-3", "5-4",
  ]);
  expect(games.filter((game) => game.chapter === 5).map((game) => game.name)).toEqual([
    "해방촌 108계단", "달고나 뽑기", "을지로 야장 먹방", "청계천 소원 동전",
  ]);
  expect(games[8].name).toBe("막차 잡기");
  // 번호의 앞자리는 늘 챕터와 같다.
  for (const game of games) expect(game.code[0]).toBe(String(game.chapter));
  const full = { stars: 3, score: 9000, unit: "점" };
  let state = initialState();
  for (const game of games) {
    expect(state.runs.some((run) => run.complete)).toBe(false);
    state = recordRun(state, game, game.code, full);
    if (state.runs[0].chapterClear) state = viewChapter(state, game.chapter);
  }
  expect(state.runs[0]).toMatchObject({ complete: true, chapterClear: true });
  expect(progress(state)).toMatchObject({ completed: 16, stars: 48, stamps: [1, 2, 3, 4, 5] });
  state = recordRun(state, games[15], "again", full);
  expect(state.runs[0]).toMatchObject({ complete: false, delta: 0, total: 48 });
});

it("동네의 게임을 모두 깨면 다음 동네가 열린다", () => {
  let state = initialState();
  const open = () => games.filter((game) => progress(state).canPlay(game.code)).at(-1)!.chapter;
  const full = { stars: 1, score: 9000, unit: "점" };
  expect(open()).toBe(1);
  for (const [i, game] of games.entries()) {
    state = recordRun(state, game, game.code, full);
    const next = games[i + 1];
    expect(open()).toBe(next?.chapter ?? 5);
  }
  // 예전에 뒤쪽 동네를 먼저 깬 기록이 있으면 그 동네까지 열어 둔다.
  state = recordRun(initialState(), games.find((game) => game.code === "4-1")!, "skip", full);
  expect(open()).toBe(4);
  expect(progress(state)).toMatchObject({ stars: 1, completed: 1, stamps: [], next: "1-1" });
  expect(progress(state).canPlay("6-1")).toBe(false);
});

it("어느 동네든 모두 깨면 도장을 주고, 방금 한 게임 다음의 남은 게임을 권한다", () => {
  let state = initialState();
  const full = { stars: 3, score: 9000, unit: "점" };
  for (const game of games.filter((game) => game.chapter === 2)) state = recordRun(state, game, game.code, full);
  expect(state.runs[0].chapterClear).toBe(true);
  expect(progress(state)).toMatchObject({ stamps: [2], pendingChapter: 2, next: "1-1" });
  expect(progress(state).nextAfter("2-3")).toBe("3-1");
  expect(viewChapter(state, 1)).toBe(state);
  state = viewChapter(state, 2);
  expect(progress(state).pendingChapter).toBeUndefined();
  expect(viewChapter(state, 2)).toBe(state);
});

it("리캡 횟수는 게임별로 더하고 판 기록에는 남기지 않는다", () => {
  const game = games[0];
  const result = { stars: 0, score: 120, unit: "m" };
  let state = recordRun(initialState(), game, "a", result);
  expect(state.feats).toBeUndefined();
  state = recordRun(state, game, "b", { ...result, feats: 3 });
  state = recordRun(state, game, "c", { ...result, feats: 4 });
  expect(state.feats).toEqual({ [game.code]: 7 });
  expect(state.runs[0]).not.toHaveProperty("feats");
});

it("동네의 게임을 처음 다 깬 날만 남기고 다시 해도 바꾸지 않는다", () => {
  const list = games.filter((game) => game.chapter === 1);
  const result = { stars: 1, score: 10, unit: "점" };
  let state = initialState();
  for (const game of list) {
    expect(state.stampDays).toBeUndefined();
    state = recordRun(state, game, game.code, result, new Date(2026, 11, 16, 23));
  }
  expect(state.stampDays).toEqual({ 1: "2026-12-16" });
  state = recordRun(state, list[0], "again", { ...result, stars: 3 }, new Date(2026, 11, 20));
  expect(state.stampDays).toEqual({ 1: "2026-12-16" });
});
