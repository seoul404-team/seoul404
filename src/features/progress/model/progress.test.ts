// @vitest-environment jsdom
import { expect, it } from "vitest";
import { games } from "../../games";
import { initialState, progress, recordRun, viewChapter } from "./progress";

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

it("남산 네 게임을 모두 성공한 시점에만 첫 도장을 발급한다", () => {
  const chapter = games.filter((game) => game.chapter === 1);
  expect(chapter).toHaveLength(4);
  const scores = [300, 3000, 350, 108];
  const units = ["m", "점", "m", "칸"];
  let state = initialState();
  chapter.forEach((game, i) => {
    state = recordRun(state, game, game.code, { stars: 1, score: scores[i], unit: units[i] });
    expect(state.runs[0].chapterClear).toBe(i === 3);
    expect(progress(state).stamps).toEqual(i === 3 ? [1] : []);
  });
  state = recordRun(state, chapter[0], "replay", { stars: 2, score: 420, unit: "m" });
  expect(state.runs[0].chapterClear).toBe(false);
  expect(progress(state).stamps).toEqual([1]);
});

it("정규 게임 15개는 도장 5개, 보너스 포함 17개는 최초 엔딩과 최대 별 51개를 만든다", () => {
  const regular = games.filter((game) => game.chapter > 0);
  const bonus = games.filter((game) => !game.chapter);
  expect(regular).toHaveLength(15);
  expect(bonus).toHaveLength(2);
  expect(new Set(games.map((game) => game.code)).size).toBe(17);
  const full = { stars: 3, score: 9000, unit: "점" };
  let state = initialState();
  for (const game of regular) {
    state = recordRun(state, game, game.code, full);
    if (state.runs[0].chapterClear) state = viewChapter(state, game.chapter);
  }
  expect(progress(state)).toMatchObject({ completed: 15, stars: 45, stamps: [1, 2, 3, 4, 5] });
  expect(state.runs.some((run) => run.complete)).toBe(false);
  state = recordRun(state, bonus[0], "bonus1", full);
  expect(state.runs[0].complete).toBe(false);
  state = recordRun(state, bonus[1], "bonus2", full);
  expect(state.runs[0]).toMatchObject({ complete: true, chapterClear: false });
  expect(progress(state)).toMatchObject({ completed: 17, stars: 51, stamps: [1, 2, 3, 4, 5] });
  state = recordRun(state, bonus[1], "again", full);
  expect(state.runs[0]).toMatchObject({ complete: false, delta: 0, total: 51 });
});

it("본편은 한 단계씩만 열리며 실패, 재시도, 보너스 기록으로 건너뛰지 못한다", () => {
  const full = { stars: 3, score: 9000, unit: "점" };
  let state = initialState();
  const main = games.filter((g) => g.chapter);
  for (const g of games.filter((g) => !g.chapter)) state = recordRun(state, g, g.code, full);
  expect(progress(state).next).toBe("1-1");
  for (const [index, g] of main.entries()) {
    const before = progress(state);
    expect(before.next).toBe(g.code);
    expect(main.filter((t) => before.canPlay(t.code))).toEqual(main.slice(0, index + 1));
    expect(viewChapter(state, g.chapter)).toBe(state);
    for (const later of main.slice(index + 1)) {
      expect(recordRun(state, later, "blocked", full)).toBe(state);
    }
    const loss = recordRun(state, g, "loss" + g.code, { ...full, stars: 0, score: 0 });
    expect(progress(loss).next).toBe(g.code);
    state = recordRun(loss, g, g.code, { ...full, stars: 1 });
    state = recordRun(state, g, "retry" + g.code, full);
    const following = main[index + 1];
    if (following && following.chapter !== g.chapter) {
      expect(progress(state).pendingChapter).toBe(g.chapter);
      expect(progress(state).canPlay(following.code)).toBe(false);
      expect(recordRun(state, following, "before-comic", full)).toBe(state);
      state = viewChapter(state, g.chapter);
      expect(progress(state).canPlay(following.code)).toBe(true);
    }
  }
  expect(progress(state)).toMatchObject({ stars: 51, completed: 17, stamps: [1, 2, 3, 4, 5] });
});
