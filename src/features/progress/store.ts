import { useSyncExternalStore } from "react";
import { type Game } from "../games";
import { defaultPreferences, progress, recordRun, viewChapter } from "./model/progress";
import { type Score, type State } from "./model/types";
import { completedVisit, load, save, watchCompletedVisit } from "./storage/local";

let current = load();
// 게임 원본처럼 안개는 저장하지 않고, 새로 열면 꺼진 상태로 시작한다.
let fog = false;

const listeners = new Set<() => void>();

let stopWatching: (() => void) | undefined;

function syncVisit() {
  if (current.onboarded) return;
  const completed = completedVisit();
  if (!completed) return;
  current = completed;
  listeners.forEach((fn) => fn());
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
  listeners.forEach((fn) => fn());
}

export function resetVisitPreferences() {
  const { language, country } = defaultPreferences;
  if (current.language === language && current.country === country) return;
  update({ language, country });
}

export function finish(game: Game, id: string, result: Score) {
  const updated = recordRun(current, game, id, result);
  if (updated === current) return false;
  update(updated);
  return true;
}

export function finishComic(chapter: number) {
  const updated = viewChapter(current, chapter);
  if (updated !== current) update(updated);
}

export function seeStory(kind: "talked" | "watched", chapter: number) {
  const seen = current[kind] ?? [];
  if (!seen.includes(chapter)) update({ [kind]: [...seen, chapter] });
}

export function setFog(value: boolean) {
  fog = value;
  listeners.forEach((fn) => fn());
}

export function useGameStore() {
  const state = useSyncExternalStore(subscribe, () => current);
  const foggy = useSyncExternalStore(subscribe, () => fog);
  return { state, update, fog: foggy, ...progress(state, foggy) };
}
