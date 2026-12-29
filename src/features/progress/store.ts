import { useSyncExternalStore } from "react";
import { type Game } from "../games";
import { defaultPreferences, everythingOpen, progress, recordRun, viewChapter } from "./model/progress";
import { type Film, type Score, type State } from "./model/types";
import { load, readChangedState, save, storageKey, watchStoredState } from "./storage/local";

let current = load();
// "전부 열기"를 켠 동안 게임 진행은 여기에만 쌓이고 내 기록은 그대로 둔다. 새로 열면 꺼져 있다.
let overlay: Partial<State> | undefined;
let shown = current;
const progressKeys: (keyof State)[] = ["best", "plays", "highs", "runs", "viewedChapters", "talked", "watched", "films", "equipped", "room"];

const listeners = new Set<() => void>();

let stopWatching: (() => void) | undefined;

function publish() {
  shown = overlay ? { ...current, ...overlay } : current;
  snapshot = undefined;
  listeners.forEach((fn) => fn());
}

type Change = (state: State) => State;
type Patch = Partial<State> | ((state: State) => Partial<State>);
const pending: Change[] = [];

function sync() {
  const stored = readChangedState();
  if (!stored) return;
  current = pending.reduce((state, change) => change(state), stored);
  publish();
}

function subscribe(fn: () => void) {
  if (!listeners.size) {
    stopWatching = watchStoredState(sync);
    sync();
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) stopWatching?.();
  };
}

function flush() {
  window.removeEventListener("pagehide", flush);
  if (!pending.length) return;
  sync();
  pending.length = 0;
  save(current);
}

function changeStored(change: Change) {
  sync();
  const next = change(current);
  if (next === current) return false;
  current = next;
  pending.push(change);
  if (pending.length === 1) {
    // 화면에는 바로 반영하고 다른 탭의 저장이 끝난 최신 상태에 같은 동작을 적용한다.
    if (navigator.locks) {
      window.addEventListener("pagehide", flush, { once: true });
      void navigator.locks.request(storageKey, flush).catch(flush);
    } else {
      flush();
    }
  }
  publish();
  return true;
}

function update(input: Patch) {
  const wasOnboarding = !current.onboarded;
  const resolve = (state: State) => typeof input === "function" ? input(state) : input;
  let durable = resolve;
  if (overlay) {
    const entries = Object.entries(resolve(shown));
    const isProgress = ([name]: [string, unknown]) => progressKeys.includes(name as keyof State);
    overlay = { ...overlay, ...Object.fromEntries(entries.filter(isProgress)) };
    if (entries.every(isProgress)) return publish();
    durable = state => Object.fromEntries(Object.entries(resolve(state)).filter(entry => !isProgress(entry)));
  }
  changeStored(state => {
    const next = { ...state, ...durable(state) };
    if (wasOnboarding && state.onboarded) {
      return { ...next, onboarded: true, gift: state.gift, language: state.language, welcomeStep: undefined };
    }
    return next;
  });
}

function changeProgress(change: Change) {
  if (!overlay) return changeStored(change);
  const next = change(shown);
  if (next === shown) return false;
  for (const key of progressKeys) {
    if (next[key] !== shown[key]) Object.assign(overlay, { [key]: next[key] });
  }
  publish();
  return true;
}

export function resetVisitPreferences() {
  const { language, country } = defaultPreferences;
  if (current.language === language && current.country === country) return;
  update({ language, country });
}

export function finish(game: Game, id: string, result: Score) {
  return changeProgress(state => recordRun(state, game, id, result));
}

export function finishComic(chapter: number) {
  changeProgress(state => viewChapter(state, chapter));
}

export function seeStory(kind: "talked" | "watched", chapter: number) {
  changeProgress(state => {
    const seen = state[kind] ?? [];
    return seen.includes(chapter) ? state : { ...state, [kind]: [...seen, chapter] };
  });
}

export function seeFilm(film: Film) {
  changeProgress(state => state.films?.includes(film) ? state : { ...state, films: [...(state.films ?? []), film] });
}

export function setOpenAll(value: boolean) {
  overlay = value ? everythingOpen() : undefined;
  publish();
}

function makeSnapshot() {
  return { state: shown, update, openAll: !!overlay, ...progress(shown) };
}

let snapshot: ReturnType<typeof makeSnapshot> | undefined;
const getSnapshot = () => snapshot ??= makeSnapshot();
const getLanguage = () => shown.language;

export function useGameStore() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage);
}
