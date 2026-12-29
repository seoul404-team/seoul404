// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { games } from "../../games";
import { initialState, progress, recordRun } from "../model/progress";
import { load, readRoom, save, writeRoom } from "./local";

const key = "seoul404:local-v9:1";
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it("프로필 배경은 정해진 색과 줄인 사진만 복원하고 기존 기록은 그대로 둔다", () => {
  const restored = (background?: unknown) => {
    localStorage.setItem(key, JSON.stringify({ nickname: "포포", nicknameEdited: true, background, best: { "1-1": 2 } }));
    const state = load();
    expect(state).toMatchObject({ nickname: "포포", best: { "1-1": 2 } });
    return state.background;
  };
  expect(restored()).toBeUndefined();
  for (const value of ["purple-light", "data:image/jpeg;base64,/9j/4AAQ"]) expect(restored(value)).toBe(value);
  for (const value of ["teal", 3, "https://example.com/a.jpg", 'data:image/jpeg;base64,AA") red', "data:image/svg+xml;base64,AAAA", "data:image/jpeg;base64," + "A".repeat(300_000)])
    expect(restored(value)).toBeUndefined();
});

it("종전 꾸미기와 프로필, 저장 장소, 게임 기록을 그대로 이어 쓴다", () => {
  const existing = {
    nickname: "포포",
    saved: ["tonkatsu"],
    equipped: ["자물쇠"],
    room: { props: { 자물쇠: { x: 93, y: 212, direction: 2 } }, popoDirection: 3 },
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
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(existing);
  expect(progress(state)).toMatchObject({ stars: 2, completed: 1, next: "1-2" });
  save(recordRun(state, games[0], "new", { stars: 3, score: 720, unit: "m" }));
  const updated = load();
  expect(updated.runs[0]).toMatchObject({ id: "new", first: false, delta: 1, total: 3 });
  expect(updated.runs[1]).toEqual(existing.runs[0]);
  expect(updated.saved).toEqual(existing.saved);
  expect(updated.room).toEqual(existing.room);
  expect(updated.equipped).toEqual(existing.equipped);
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
      best: { "1-1": 2, "1-3": 3, "2-3": 2, "5-2": 8, invalid: 2 },
      plays: { "1-1": 1, "1-3": 3, invalid: 9 },
      highs: { "1-3": 880 },
      saved: ["tower", "tower"],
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
  expect(progress(state)).toMatchObject({ completed: 3, stars: 7, next: "1-2" });
  save(recordRun(state, games[1], "a", { stars: 1, score: 3000, unit: "점" }));
  expect(progress(load())).toMatchObject({ completed: 4, stars: 8, stamps: [1], next: "2-1" });
});

it("게스트 이름 700개 조합은 서로 다르고 프로필의 12자 제한을 지킨다", () => {
  const random = vi.spyOn(Math, "random");
  const names = new Set<string>();
  for (let i = 0; i < 700; i++) {
    random.mockReturnValue((i + 0.5) / 700 * 0.6);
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
  const random = vi.spyOn(Math, "random").mockReturnValue(0.999 * 0.6);
  expect(load().nickname).toBe("호떡 뒤집는 별빛고양이");
  random.mockReturnValue(0);
  expect(load()).toMatchObject({ ...old, nickname: "호떡 뒤집는 별빛고양이" });
});

it("번호를 바꾸기 전의 저장 칸에서는 이름과 저장 장소만 옮기고 게임 기록은 불러오지 않는다", () => {
  const retired = "seoul404:local-v8:1";
  const profile = { nickname: "포포", saved: ["tower"], language: "English", onboarded: true };
  localStorage.setItem(retired, JSON.stringify({
    ...profile,
    best: { "1-1": 3, "1-4": 2, "5-1": 3, "bonus-2": 3 },
    plays: { "1-1": 4, "5-1": 1 },
    highs: { "1-1": 900, "5-1": 2000 },
    runs: [{ id: "old", code: "5-1", stars: 3, score: 2000, unit: "점", total: 11 }],
    viewedChapters: [1],
    equipped: ["자물쇠"],
    room: { popoDirection: 1, props: {} },
    discovered: ["tower"],
  }));
  const state = load();
  expect(state).toMatchObject({ ...profile, best: {}, plays: {}, highs: {}, runs: [], viewedChapters: [], equipped: [] });
  expect(state).not.toHaveProperty("room");
  expect(state).not.toHaveProperty("discovered");
  expect(progress(state)).toMatchObject({ completed: 0, stars: 0, next: "1-1" });
  expect(localStorage.getItem(retired)).toBeNull();
  expect(load()).toEqual(state);
});

it("새 저장 칸이 있으면 예전 저장 칸은 보지 않는다", () => {
  save(recordRun(initialState("포포"), games[0], "new", { stars: 1, score: 300, unit: "m" }));
  localStorage.setItem("seoul404:local-v8:1", JSON.stringify({ nickname: "옛이름", best: { "5-1": 3 } }));
  expect(load()).toMatchObject({ nickname: "포포", best: { "1-1": 1 } });
});

const exploreKey = key + ":room:explore";
const explore = {
  equipped: ["빈백", "노란 우비"],
  room: { props: { 빈백: { x: 88, y: 344, direction: 4 } }, popoDirection: 5 },
};

it("탭을 닫아도 탐사 방과 착용 목록은 남고 자유 모드만 초기화된다", () => {
  const state = { ...initialState(), best: { "1-1": 2 }, ...explore };
  save(state);
  expect(sessionStorage.getItem(exploreKey)).toBeNull();
  writeRoom(true, { equipped: ["딸기 리본"], room: { props: {}, popoDirection: 1 } });
  expect(readRoom(true).equipped).toEqual(["딸기 리본"]);
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(state);
  sessionStorage.clear();
  expect(readRoom(true).equipped).toEqual([]);
  expect(load()).toEqual(state);
});

it("탭에만 있는 탐사 방을 한 번 옮기고 자유 모드와 기존 기록은 보존한다", () => {
  const stored = { nickname: "포포", best: { "1-1": 2 }, equipped: [] };
  localStorage.setItem(key, JSON.stringify(stored));
  sessionStorage.setItem(exploreKey, JSON.stringify(explore));
  writeRoom(true, { equipped: ["딸기 리본"], room: { props: {}, popoDirection: 1 } });
  expect(load()).toMatchObject(explore);
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ ...stored, ...explore });
  expect(sessionStorage.getItem(exploreKey)).toBeNull();
  expect(readRoom(true).equipped).toEqual(["딸기 리본"]);

  // 다른 탭에 남았던 예전 방이 새 저장본을 덮어쓰면 안 된다.
  sessionStorage.setItem(exploreKey, JSON.stringify({ equipped: [], room: { props: {}, popoDirection: 0 } }));
  const write = vi.spyOn(Storage.prototype, "setItem");
  expect(load()).toMatchObject(explore);
  expect(write).not.toHaveBeenCalled();
});

it("탐사 방을 옮길 때 기존 착용 목록이 있으면 유지한다", () => {
  localStorage.setItem(key, JSON.stringify({ nickname: "포포", equipped: ["자물쇠"] }));
  sessionStorage.setItem(exploreKey, JSON.stringify(explore));
  expect(load()).toMatchObject({ room: explore.room, equipped: ["자물쇠"] });
  expect(load().equipped).toEqual(["자물쇠"]);
});

it("저장 실패 시 탐사 세션을 남겨 두고 다음 로드에서 다시 옮긴다", () => {
  const raw = JSON.stringify(explore);
  sessionStorage.setItem(exploreKey, raw);
  vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => { throw new Error("quota"); });
  expect(load()).toMatchObject(explore);
  expect(localStorage.getItem(key)).toBeNull();
  expect(sessionStorage.getItem(exploreKey)).toBe(raw);
  expect(load()).toMatchObject(explore);
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject(explore);
  expect(sessionStorage.getItem(exploreKey)).toBeNull();
});

it("리캡 횟수를 다시 불러오고 잘못된 값은 버린다", () => {
  localStorage.setItem(key, JSON.stringify({ feats: { "1-1": 7, "1-2": -1, "1-3": 1.5, "2-1": "9", invalid: 4 } }));
  expect(load().feats).toEqual({ "1-1": 7 });
  localStorage.setItem(key, JSON.stringify({ feats: { "1-1": 0 } }));
  expect(load().feats).toBeUndefined();
});

it.each([false, true])("구버전 인트로 단계만 정리하고 기존 기록을 보존한다 (완료 %s)", onboarded => {
  const profile = { nickname: "포포", nicknameEdited: true, onboarded, color: 2, saved: ["tower"], films: ["intro"] };
  localStorage.setItem(key, JSON.stringify({ ...profile, welcomeStep: "story" }));
  expect(load().welcomeStep).toBe(onboarded ? undefined : "guest");
  expect(JSON.parse(localStorage.getItem(key)!)).toEqual(onboarded ? profile : { ...profile, welcomeStep: "guest" });
});
