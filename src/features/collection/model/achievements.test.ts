import { expect, it } from "vitest";
import { games } from "../../games";
import { initialState, progress, recordRun } from "../../progress/model/progress";
import { achievements } from "./achievements";

it("업적은 초기 상태에서 모두 미달성이며 실제 최고 별 기록에 따라 달성된다", () => {
  let state = initialState("고양이");
  const read = () => achievements({ ...state, ...progress(state) });
  expect(read().filter((award) => award.earned)).toHaveLength(0);
  expect(read().find((award) => award.title === "서울 완벽")?.detail).toBe("별 0 / 48");
  state = recordRun(state, games[0], "failed", { stars: 0, score: 10, unit: "m" });
  expect(read().filter((award) => award.earned)).toHaveLength(0);
  state = recordRun(state, games[0], "clear", { stars: 3, score: 500, unit: "m" });
  expect(read().filter((award) => award.earned).map((award) => award.title)).toEqual(["첫 별 세 개", "지구 적응기"]);
  const drone = games.find((game) => game.code === "2-3")!;
  state = recordRun(state, drone, "drone", { stars: 3, score: 500, unit: "점" });
  expect(read().find((award) => award.title === "드론쇼 관람")?.earned).toBe(true);
  // 게임이 모두 열려 있어도 깬 동네만 센다.
  expect(read().find((award) => award.title === "서울 구경")).toMatchObject({ earned: false, detail: "동네 2 / 5" });
});

const awardsFor = (state: ReturnType<typeof initialState>) => achievements({ ...state, ...progress(state) });

it("한강 산책은 라면과 드론쇼를 각각 한 번 이상 성공해야 한다", () => {
  let state = initialState();
  const walk = () => awardsFor(state).find(a => a.title === "한강 산책");
  const play = (code: string, stars: number) => {
    state = recordRun(state, games.find(g => g.code === code)!, String(state.runs.length), { stars, score: 100, unit: "점" });
  };
  play("2-3", 1);
  play("2-3", 2);
  play("2-2", 0);
  expect(walk()).toMatchObject({ earned: false, progress: "1 / 2" });
  play("2-2", 1);
  expect(walk()).toMatchObject({ earned: true, progress: "2 / 2", item: "벤치" });
});

it.each([
  ["highs", "1-1", 1000, "하늘과 가까워지는 중"],
  ["highs", "3-2", 30, "지식의 탑"],
  ["highs", "4-1", 1000, "서울숲 라이더"],
  ["best", "1-2", 3, "겉바속촉"],
  ["best", "3-3", 3, "집에 갈 수 있겠어"],
  ["best", "4-2", 3, "명예 지구인"],
  ["feats", "2-2", 30, "한강 라면집 사장님"],
  ["feats", "4-3", 30, "줄은 뒤에 있어요"],
  ["feats", "5-1", 1080, "백팔번뇌"],
  ["feats", "5-4", 50, "소원을 말해봐"],
  ["feats", "1-2", 10, "오늘도 숯불구이"],
  ["feats", "5-2", 5, "원래 이렇게 먹는 거야"],
  ["feats", "4-2", 10, "아직 지구가 낯설어"],
] as const)("%s %s의 목표 %i에서 %s 달성", (key, code, target, title) => {
  const read = (value: number) => awardsFor({ ...initialState(), [key]: { [code]: value } }).find(a => a.title === title);
  expect(read(target - 1)?.earned).toBe(false);
  expect(read(target)?.earned).toBe(true);
});

it("실패한 판의 행동과 시도도 누적하고 같은 게임 9회와 전체 7회를 구분한다", () => {
  let state = initialState();
  const earned = () => awardsFor(state).filter(a => a.earned).map(a => a.title);
  for (let i = 0; i < 9; i++) {
    state = recordRun(state, games[1], String(i), { stars: 0, score: 0, unit: "점", feats: 2 });
    if (i === 6) expect(earned()).toEqual(["서울살이 일주일", "오늘도 숯불구이"]);
  }
  expect(earned()).toContain("고양이 목숨은 아홉 개");
});

it("서로 다른 게임 수와 최고 별을 기준으로 탐사 및 고난도 업적을 판정한다", () => {
  const read = (count: number, stars: number) => {
    const best = Object.fromEntries(games.slice(0, count).map(g => [g.code, stars]));
    return awardsFor({ ...initialState(), best }).filter(a => a.earned).map(a => a.title);
  };
  expect(read(4, 3)).not.toContain("제법 익숙한데?");
  expect(read(5, 1)).toContain("제법 익숙한데?");
  expect(read(9, 3)).not.toContain("서울의 별을 따다");
  expect(read(10, 3)).toContain("서울의 별을 따다");
  expect(read(15, 3)).not.toContain("지구인 다 됐네");
  expect(read(16, 1)).toContain("지구인 다 됐네");
  expect(read(16, 1)).not.toContain("서울 명예시민");
  expect(read(16, 2)).toContain("서울 명예시민");
});

it.each([
  [1, "남산", 9], [2, "망원동", 9], [3, "강남", 9], [4, "성수", 9], [5, "을지로", 12],
] as const)("%i장 %s 완벽은 해당 권역의 별 %i개만 합산한다", (chapter, name, target) => {
  const state = initialState();
  const area = games.filter(game => game.chapter === chapter);
  for (const game of area) state.best[game.code] = 3;
  const read = () => awardsFor(state).filter(a => a.chapter !== undefined);
  expect(read().filter(a => a.earned).map(a => a.title)).toEqual([name + " 완벽"]);
  state.best[area[0].code] = 2;
  expect(read().find(a => a.chapter === chapter)).toMatchObject({
    earned: false, value: target - 1, target, goal: name + "의 모든 별 모으기",
  });
});
