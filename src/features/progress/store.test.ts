// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { setOpenAll, useGameStore, useLanguage } from "./store";

it("같은 진행 상태를 공유하고 언어 변경과 임시 해금을 각각 반영한다", () => {
  const first = renderHook(useGameStore);
  const second = renderHook(useGameStore);
  let renders = 0;
  const language = renderHook(() => {
    renders++;
    return useLanguage();
  });
  const initial = first.result.current;
  const initialRenders = renders;
  expect(second.result.current).toBe(initial);
  act(() => setOpenAll(true));
  expect(first.result.current.stars).toBe(48);
  expect(second.result.current).toBe(first.result.current);
  expect(renders).toBe(initialRenders);
  act(() => setOpenAll(false));
  expect(first.result.current.stars).toBe(initial.stars);
  act(() => first.result.current.update({ language: "English" }));
  expect(language.result.current).toBe("English");
});

it("자유 모드에서 꾸미고 게임을 해도 끄면 탐사 방, 옷, 게임 기록이 돌아온다", async () => {
  const key = "seoul404:local-v9:1";
  const explore = { equipped: ["노란 우비"], room: { props: {}, popoDirection: 5 } };
  const free = { equipped: ["딸기 리본"], room: { props: {}, popoDirection: 1 } };
  localStorage.setItem(key, JSON.stringify({ nickname: "포포", ...explore }));
  vi.resetModules();
  const store = await import("./store");
  const { games } = await import("../games");
  const { result, unmount } = renderHook(store.useGameStore);
  try {
    act(() => { store.finish(games[0], "explore", { stars: 1, score: 300, unit: "m" }); });
    const before = result.current.state;
    const raw = localStorage.getItem(key);
    act(() => store.setOpenAll(true));
    act(() => {
      result.current.update(free);
      store.finish(games[0], "free", { stars: 3, score: 900, unit: "m" });
    });
    expect(result.current.state).toMatchObject(free);
    expect(result.current.state.runs[0].id).toBe("free");
    act(() => store.setOpenAll(false));
    expect(result.current.state).toMatchObject(explore);
    expect(result.current.state).toEqual(before);
    expect(localStorage.getItem(key)).toBe(raw);
    act(() => store.setOpenAll(true));
    expect(result.current.state).toMatchObject(free);
  } finally {
    unmount();
    sessionStorage.removeItem(key + ":room:free");
  }
});

it("저장 이벤트보다 먼저 수정해도 두 탭의 설정과 게임 시도를 모두 보존한다", async () => {
  const key = "seoul404:local-v9:1";
  localStorage.setItem(key, JSON.stringify({ onboarded: true, gift: true, nickname: "포포" }));
  const queued: (() => void)[] = [];
  const descriptor = Object.getOwnPropertyDescriptor(navigator, "locks");
  Object.defineProperty(navigator, "locks", { configurable: true, value: {
    request: (_name: string, commit: () => boolean) => new Promise<boolean>(resolve => {
      queued.push(() => resolve(commit()));
    }),
  } });
  const tab = async () => {
    vi.resetModules();
    const store = await import("./store");
    const { result, unmount } = renderHook(store.useGameStore);
    return { store, result, unmount };
  };
  try {
    const a = await tab();
    const b = await tab();
    const { games } = await import("../games");
    const afterSave = renderHook(a.store.useAfterLocalSave);
    const navigate = vi.fn();
    const game = games[0];
    const score = { stars: 2, score: 100, unit: "점" };
    act(() => {
      a.result.current.update({ sound: false });
      b.result.current.update({ country: "대만" });
      a.store.finish(game, "first", score);
      b.store.finish(game, "second", score);
      b.store.finish(game, "first", score);
      afterSave.result.current(navigate);
    });
    // 페이지가 가려지는 중에도 다른 탭이 가진 쓰기 잠금을 우회하지 않는다.
    window.dispatchEvent(new Event("pagehide"));
    expect(JSON.parse(localStorage.getItem(key)!)).not.toHaveProperty("country", "대만");
    expect(a.result.current.state.sound).toBe(false);
    expect(b.result.current.state.country).toBe("대만");
    expect(navigate).not.toHaveBeenCalled();
    await act(async () => {
      while (queued.length) queued.shift()!();
      window.dispatchEvent(new StorageEvent("storage", { key }));
    });
    expect(navigate).toHaveBeenCalledOnce();
    afterSave.unmount();
    const persisted = JSON.parse(localStorage.getItem(key)!);
    for (const state of [a.result.current.state, b.result.current.state, persisted]) {
      expect(state).toMatchObject({ sound: false, country: "대만", plays: { [game.code]: 2 } });
      expect(state.runs).toMatchObject([{ id: "second", first: false }, { id: "first", first: true }]);
    }
    act(() => {
      a.store.setOpenAll(true);
      a.store.finish(game, "preview", score);
      a.result.current.update({ country: "일본" });
      while (queued.length) queued.shift()!();
    });
    expect(a.result.current.state.runs[0].id).toBe("preview");
    expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ country: "일본", runs: persisted.runs });
    a.unmount();
    b.unmount();
  } finally {
    if (descriptor) Object.defineProperty(navigator, "locks", descriptor);
    else Reflect.deleteProperty(navigator, "locks");
  }
});

it("휴대폰에서는 처음부터 모두 열되 별과 도장은 실제로 깬 만큼만 저장한다", async () => {
  const key = "seoul404:local-v9:1";
  localStorage.setItem(key, JSON.stringify({ nickname: "포포", onboarded: true }));
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)" }));
  vi.resetModules();
  const store = await import("./store");
  const { games } = await import("../games");
  const { result, unmount } = renderHook(store.useGameStore);
  try {
    expect(games.every(({ code }) => result.current.canPlay(code) && result.current.opened(code, 3))).toBe(true);
    expect(result.current).toMatchObject({ openAll: false, unlocked: true, stars: 0, completed: 0, stamps: [], next: "1-1" });
    expect(result.current.cleared("1-1")).toBe(false);
    act(() => { store.finish(games[15], "phone", { stars: 2, score: 900, unit: "m" }); });
    expect(result.current).toMatchObject({ stars: 2, completed: 1, stamps: [] });
    expect(result.current.state.runs[0]).toMatchObject({ id: "phone", first: true });
    await vi.waitFor(() => expect(JSON.parse(localStorage.getItem(key)!).best).toEqual({ [games[15].code]: 2 }));
  } finally {
    unmount();
    vi.unstubAllGlobals();
    localStorage.removeItem(key);
  }
});
