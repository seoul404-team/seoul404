import { useSyncExternalStore } from "react";
import { type Game } from "../games";
import { defaultPreferences, everythingOpen, progress, recordRun, viewChapter } from "./model/progress";
import { type Film, type Score, type State } from "./model/types";
import { completedVisit, load, save, watchCompletedVisit } from "./storage/local";

let current = load();
// "자유 모드"를 켠 동안 게임 진행은 여기에만 쌓이고 내 기록은 그대로 둔다. 새로 열면 꺼져 있다.
let overlay: Partial<State> | undefined;
let shown = current;
const progressKeys = ["best", "plays", "highs", "runs", "viewedChapters", "talked", "watched", "films", "equipped", "room"];

const listeners = new Set<() => void>();

let stopWatching: (() => void) | undefined;

function publish() {
  shown = overlay ? { ...current, ...overlay } : current;
  snapshot = undefined;
  listeners.forEach((fn) => fn());
}

function syncVisit() {
  if (current.onboarded) return;
  const completed = completedVisit();
  if (!completed) return;
  current = completed;
  publish();
}

function subscribe(fn: () => void) {
  if (!listeners.size) {
    stopWatching = watchCompletedVisit(syncVisit);
    syncVisit();
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) stopWatching?.();
  };
}

function update(patch: Partial<State>) {
  if (overlay) {
    // 이름, 저장한 장소 같은 설정은 켠 동안에도 그대로 저장한다.
    const isProgress = ([name]: [string, unknown]) => progressKeys.includes(name);
    const entries = Object.entries(patch);
    overlay = { ...overlay, ...Object.fromEntries(entries.filter(isProgress)) };
    patch = Object.fromEntries(entries.filter((entry) => !isProgress(entry)));
  }
  // storage 이벤트가 도착하기 전에 예전 탭이 먼저 저장할 수도 있다.
  const completed = !current.onboarded && completedVisit();
  if (completed) {
    current = {
      ...completed,
      ...patch,
      onboarded: true,
      gift: completed.gift,
      language: completed.language,
      welcomeStep: undefined,
    };
  } else {
    current = { ...current, ...patch };
  }
  save(current);
  publish();
}

export function resetVisitPreferences() {
  const { language, country } = defaultPreferences;
  if (current.language === language && current.country === country) return;
  update({ language, country });
}

export function finish(game: Game, id: string, result: Score) {
  const updated = recordRun(shown, game, id, result);
  if (updated === shown) return false;
  update(updated);
  return true;
}

export function finishComic(chapter: number) {
  const updated = viewChapter(shown, chapter);
  if (updated !== shown) update(updated);
}

export function seeStory(kind: "talked" | "watched", chapter: number) {
  const seen = shown[kind] ?? [];
  if (!seen.includes(chapter)) update({ [kind]: [...seen, chapter] });
}

export function seeFilm(film: Film) {
  const seen = shown.films ?? [];
  if (!seen.includes(film)) update({ films: [...seen, film] });
}

// 진행이 아니라 안내를 봤는지만 남기므로 "자유 모드"를 켠 동안에도 저장한다.
export function seeGuide(code: string) {
  const seen = shown.guided ?? [];
  if (!seen.includes(code)) update({ guided: [...seen, code] });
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
