import { useSyncExternalStore } from "react";
import { progress, storageKey, useGameStore, type State } from "../../progress";
import { achievements, type Achievement } from "./achievements";

const key = storageKey + ":unread-achievements";
const listeners = new Set<() => void>();
let fallback: string | undefined;
let pending: { runId: string; awards: Achievement[] } | undefined;

function read() {
  try { return fallback ?? localStorage.getItem(key) ?? ""; }
  catch { return fallback ?? ""; }
}

function write(ids: Set<string>) {
  const value = [...ids].join(",");
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    fallback = undefined;
  } catch { fallback = value; }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const sync = (event: StorageEvent) => {
    if (event.key === key || !event.key) listener();
  };
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener("storage", sync);
    listeners.delete(listener);
  };
}

function earned(state: State) {
  return achievements({ ...state, ...progress(state) }, state.language).filter(a => a.earned);
}

export function notifyAchievements(before: State, after: State) {
  const previous = new Set(earned(before).map(a => a.id));
  const awards = earned(after).filter(a => !previous.has(a.id));
  pending = awards.length ? { runId: after.runs[0].id, awards } : undefined;
  if (!awards.length) return;
  const ids = new Set(read().split(",").filter(Boolean));
  awards.forEach(a => ids.add(a.id));
  write(ids);
}

// 토스트는 현재 탭의 결과 진입에서만 소비한다. NEW는 도감에서 해당 업적이 보일 때까지 남긴다.
export function takeAwards(runId: string) {
  if (pending?.runId !== runId) return;
  const { awards } = pending;
  pending = undefined;
  return awards;
}

export function markAwardRead(id: string) {
  const ids = new Set(read().split(",").filter(Boolean));
  if (ids.delete(id)) write(ids);
}

export function useUnreadAwards() {
  const raw = useSyncExternalStore(subscribe, read);
  const { state, openAll } = useGameStore();
  const ids = new Set<string>();
  if (!openAll && raw) {
    const unread = raw.split(",");
    for (const award of earned(state)) if (unread.includes(award.id)) ids.add(award.id);
  }
  return ids;
}
