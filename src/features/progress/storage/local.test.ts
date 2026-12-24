// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { games } from "../../games";
import { initialState, progress, recordRun } from "../model/progress";
import { load, save } from "./local";

const key = "seoul404:local-v8:1";
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it("기존 V8의 프로필, 기지, 저장 장소와 게임 기록을 이어 쓴다", () => {
  const existing = {
    nickname: "포포",
    saved: ["tonkatsu"],
    equipped: ["자물쇠"],
    onboarded: true,
    started: "2026-12-17T00:00:00.000Z",
    best: { "1-1": 2 },
    highs: { "1-1": 420 },
    plays: { "1-1": 1 },
    runs: [
      {
        id: "old",
        code: "1-1",
        stars: 2,
        score: 420,
        unit: "m",
        first: true,
        delta: 2,
        total: 2,
        chapterClear: false,
        complete: false,
        record: true,
      },
    ],
  };
  localStorage.setItem(key, JSON.stringify(existing));
  const state = load();
  expect(state).toMatchObject(existing);
  expect(progress(state)).toMatchObject({ stars: 2, completed: 1, next: "1-2" });
  save(recordRun(state, games[0], "new", { stars: 3, score: 720, unit: "m" }));
  const updated = load();
  expect(updated.runs[0]).toMatchObject({ id: "new", first: false, delta: 1, total: 3 });
  expect(updated.runs[1]).toEqual(existing.runs[0]);
  expect(updated.saved).toEqual(existing.saved);
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(updated);
});

it("최근 50개 결과와 전체 시도 횟수를 구분해 보관한다", () => {
  let state = initialState();
  for (let i = 1; i <= 51; i++) {
    state = recordRun(state, games[0], String(i), { stars: 1, score: 300, unit: "m" });
  }
  save(state);
  const { runs, plays } = load();
  expect(runs).toHaveLength(50);
  expect(runs[0].id).toBe("51");
  expect(runs.at(-1)?.id).toBe("2");
  expect(plays["1-1"]).toBe(51);
});

it("기기 저장소가 차단돼도 진행 상태를 계산할 수 있다", () => {
  const blocked = () => {
    throw new Error("blocked");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
  const state = recordRun(load(), games[0], "local", { stars: 2, score: 420, unit: "m" });
  expect(() => save(state)).not.toThrow();
  expect(progress(state).stars).toBe(2);
});

it("순서를 건너뛴 기록은 유지하고 잘못된 값만 버린다", () => {
  localStorage.setItem(
    key,
    JSON.stringify({
      best: { "1-1": 2, "1-3": 3, "2-3": 2, "5-1": 8, invalid: 2 },
      plays: { "1-1": 1, "1-3": 3, invalid: 9 },
      highs: { "1-3": 880 },
      saved: ["tower", "tower"],
      discovered: ["tower", "tower"],
      viewedChapters: [1, 2, 3],
      runs: [null, {}],
    }),
  );
  const state = load();
  expect(state.best).toEqual({ "1-1": 2, "1-3": 3, "2-3": 2 });
  expect(state.plays).toEqual({ "1-1": 1, "1-3": 3 });
  expect(state).toMatchObject({
    highs: { "1-3": 880 },
    saved: ["tower"],
    viewedChapters: [1, 2, 3],
    runs: [],
  });
  expect(state).not.toHaveProperty("discovered");
  expect(JSON.parse(localStorage.getItem(key)!)).not.toHaveProperty("discovered");
  expect(progress(state)).toMatchObject({ completed: 3, stars: 7, next: "1-2" });
  save(recordRun(state, games[1], "a", { stars: 1, score: 3000, unit: "점" }));
  expect(progress(load())).toMatchObject({ completed: 4, stars: 8, stamps: [1], next: "2-1" });
});

it("게스트 이름 700개 조합은 서로 다르고 프로필의 12자 제한을 지킨다", () => {
  const random = vi.spyOn(Math, "random");
  const names = new Set<string>();
  for (let i = 0; i < 700; i++) {
    random.mockReturnValue((i + 0.5) / 700);
    const { nickname } = initialState();
    expect(nickname.endsWith("고양이")).toBe(true);
    expect(nickname.length).toBeLessThanOrEqual(12);
    names.add(nickname);
  }
  expect(names.size).toBe(700);
  expect(names.has("치즈 먹는 고양이")).toBe(true);
  expect(names.has("호떡 뒤집는 별빛고양이")).toBe(true);
});

it("이전 자동 이름만 고양이로 바꾸고 직접 정한 같은 이름은 유지한다", () => {
  const state = { nickname: "치즈 먹는 토끼", saved: ["tower"], best: { "1-1": 2 } };
  localStorage.setItem(key, JSON.stringify(state));
  expect(load()).toMatchObject({ ...state, nickname: "치즈 먹는 고양이" });
  expect(load().nickname).toBe("치즈 먹는 고양이");
  localStorage.setItem(key, JSON.stringify({ ...state, nicknameEdited: true }));
  expect(load().nickname).toBe(state.nickname);
});

it("첫 생성한 이름은 재접속해도 유지하고 직접 저장한 이름은 덮어쓰지 않는다", () => {
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  expect(load().nickname).toBe("치즈 먹는 고양이");
  random.mockReturnValue(0.999);
  const state = load();
  expect(state.nickname).toBe("치즈 먹는 고양이");
  save({ ...state, nickname: "게스트 여행자", nicknameEdited: true });
  expect(load().nickname).toBe("게스트 여행자");
});

it("이전 고정 게스트 이름만 한 번 바꾸고 진행도와 저장 장소는 유지한다", () => {
  const old = { nickname: "게스트 여행자", best: { "1-1": 2 }, saved: ["tower"] };
  localStorage.setItem(key, JSON.stringify(old));
  const random = vi.spyOn(Math, "random").mockReturnValue(0.999);
  expect(load().nickname).toBe("호떡 뒤집는 별빛고양이");
  random.mockReturnValue(0);
  expect(load()).toMatchObject({ ...old, nickname: "호떡 뒤집는 별빛고양이" });
});

it("이미 이름이 저장된 사용자도 단순 열람 기록만 제거하고 게임과 저장 장소를 보존한다", () => {
  const state = recordRun(initialState("포포"), games[0], "won", { stars: 1, score: 240, unit: "m" });
  localStorage.setItem(key, JSON.stringify({ ...state, saved: ["tower"], discovered: ["tower", "ilmi"] }));
  const restored = load();
  expect(restored).toEqual({ ...state, saved: ["tower"] });
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(restored);
});

it("예전 순서로 깬 기록은 순서가 바뀌어도 지우지 않고, 새로 끼어든 게임부터 이어 간다", () => {
  const codes = ["1-1", "1-2", "1-3", "1-4", "2-1", "2-2", "2-3", "3-1", "3-2", "4-1"];
  const old = {
    nickname: "포포",
    best: Object.fromEntries([...codes, "bonus-2"].map((code) => [code, 2])),
    plays: Object.fromEntries([...codes, "bonus-2"].map((code) => [code, 1])),
    highs: Object.fromEntries([...codes, "bonus-2"].map((code) => [code, 500])),
    viewedChapters: [1, 2, 3],
    runs: [{ id: "old", code: "4-1", stars: 2, score: 500, unit: "m", first: true, delta: 2, total: 51,
      chapterClear: false, complete: false, record: true }],
  };
  localStorage.setItem(key, JSON.stringify(old));
  let state = load();
  expect(state).toMatchObject(old);
  // 숨긴 게임의 별은 합계에서 빠진다.
  expect(progress(state)).toMatchObject({ completed: 10, stars: 20, stamps: [1, 2], next: "bonus-1" });
  expect(progress(state).cleared("4-1")).toBe(true);

  state = recordRun(state, games.find((game) => game.code === "bonus-1")!, "last-train", { stars: 1, score: 400, unit: "m" });
  expect(state.runs[0]).toMatchObject({ chapterClear: true, total: 21 });
  save(state);
  expect(load()).toEqual(state);
  expect(progress(load())).toMatchObject({ stamps: [1, 2, 3], next: "4-2" });
  expect(localStorage.getItem(key + ":before-fow")).toBeNull();
});
