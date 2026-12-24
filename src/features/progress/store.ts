import { useSyncExternalStore } from "react";
import { type Game } from "../games";
import { progress, recordRun, viewChapter } from "./model/progress";
import { type Score, type State } from "./model/types";
import { load, save } from "./storage/local";

let current = load();
// 게임 원본처럼 안개는 저장하지 않고, 새로 열면 꺼진 상태로 시작한다.
let fog = false;

const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function update(patch: Partial<State>) {
  current = { ...current, ...patch };
  save(current);
  listeners.forEach((fn) => fn());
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
