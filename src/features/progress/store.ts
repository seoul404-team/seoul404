import { useSyncExternalStore } from "react";
import { type Game } from "../games";
import { progress, recordRun, viewChapter } from "./model/progress";
import { type Score, type State } from "./model/types";
import { load, save } from "./storage/local";

let current = load();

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

export function useGameStore() {
  const state = useSyncExternalStore(subscribe, () => current);
  return { state, update, ...progress(state) };
}
