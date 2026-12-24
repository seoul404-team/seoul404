import { expect, it } from "vitest";
import { games } from "../../games";
import { initialState, progress, recordRun } from "../../progress/model/progress";
import { achievements } from "./achievements";

it("업적은 초기 상태에서 모두 미달성이며 실제 최고 별 기록에 따라 달성된다", () => {
  let state = initialState("고양이");
  const read = () => achievements({ ...progress(state), best: state.best });
  expect(read().filter((award) => award.earned)).toHaveLength(0);
  expect(read().find((award) => award.title === "서울 완벽")?.detail).toBe("별 0 / 48");
  state = recordRun(state, games[0], "failed", { stars: 0, score: 10, unit: "m" });
  expect(read().filter((award) => award.earned)).toHaveLength(0);
  state = recordRun(state, games[0], "clear", { stars: 3, score: 500, unit: "m" });
  expect(read().filter((award) => award.earned).map((award) => award.title)).toEqual(["첫 별 세 개"]);
  const drone = games.find((game) => game.code === "2-3")!;
  state = recordRun(state, drone, "drone", { stars: 3, score: 500, unit: "점" });
  expect(read().find((award) => award.title === "드론쇼 관람")?.earned).toBe(true);
  // 게임이 모두 열려 있어도 깬 동네만 센다.
  expect(read().find((award) => award.title === "서울 구경")).toMatchObject({ earned: false, detail: "동네 2 / 5" });
});
