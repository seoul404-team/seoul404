import { useEffect, useRef, useSyncExternalStore } from "react";
import { hiddenColor } from "../../shared/assets/popo";
import { type Game } from "../games";
import { everythingOpen, initialState, opensEverything, progress, recordRun, viewChapter } from "./model/progress";
import { type Film, type Outcome, type State } from "./model/types";
import {
  freeOnThisTab, gameRecords, load, readChangedState, readFreeRecords, readRoom, rememberMode,
  save, saveFreeRecords, storageKey, watchStoredState, writeRoom,
} from "./storage/local";
import { applySettings, clearPendingSettings, isPendingSetting, queueSettings, readPendingSettings } from "./storage/preferences";

let committed = load();
let journals = readPendingSettings();
let current = applySettings(committed, journals);
const unlocked = opensEverything();
let free = readFreeRecords() ?? gameRecords(initialState());
// 모바일의 기존 방은 계속 저장하고, PC의 시연용 방만 탭 안에서 분리한다.
const preview = () => ({ ...everythingOpen(), ...(unlocked ? {} : readRoom(true)) });
let overlay: Partial<State> | undefined = unlocked || freeOnThisTab() ? preview() : undefined;
const display = (state: State) => overlay ? { ...state, ...free, ...overlay } : state;
let shown = display(current);
const progressKeys: (keyof State)[] = ["best", "plays", "highs", "feats", "stampDays", "runs", "viewedChapters", "talked", "watched", "films", "equipped", "room"];

const listeners = new Set<() => void>();

let stopWatching: (() => void) | undefined;

function publish() {
  // 투어는 완료 기록을 쓴 뒤 닫아야 그 직후 다시 열어도 반복되지 않는다.
  const visible = current.onboarded === committed.onboarded ? current : { ...current, onboarded: committed.onboarded };
  shown = display(visible);
  snapshot = undefined;
  listeners.forEach((fn) => fn());
}

type Change = (state: State) => State;
type Patch = Partial<State> | ((state: State) => Partial<State>);
const pending: Change[] = [];
const pendingFree: Change[] = [];
let scheduled: Promise<boolean> | undefined;

function sync() {
  const stored = readChangedState();
  const records = readFreeRecords();
  const entries = readPendingSettings();
  if (!stored && !records && entries.length === journals.length && entries.every((e, i) => e.key === journals[i].key)) return;
  if (stored) committed = stored;
  journals = entries;
  current = pending.reduce((state, change) => change(state), applySettings(committed, entries));
  if (records) free = gameRecords(pendingFree.reduce<State>((state, change) => change(state), { ...current, ...records }));
  publish();
}

function resume() {
  sync();
  if (journals.length || pending.length || pendingFree.length) schedule();
}

function subscribe(fn: () => void) {
  if (!listeners.size) {
    stopWatching = watchStoredState(resume, isPendingSetting);
    resume();
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size) stopWatching?.();
  };
}

function flush() {
  sync();
  if (pendingFree.length) {
    saveFreeRecords(free);
    pendingFree.length = 0;
  }
  if (!journals.length && !pending.length) return;
  const saved = save(current);
  const visitChanged = committed.onboarded !== current.onboarded;
  committed = current;
  pending.length = 0;
  if (saved) {
    clearPendingSettings(journals);
    journals = [];
  }
  if (visitChanged) publish();
}

function schedule() {
  if (!navigator.locks) return flush();
  if (!scheduled) {
    scheduled = navigator.locks.request(storageKey, () => {
      scheduled = undefined;
      flush();
      return true;
    }).catch((error: unknown) => {
      scheduled = undefined;
      if (error instanceof DOMException && error.name === "SecurityError") {
        flush();
        return true;
      }
      return false;
    });
  }
  return scheduled;
}

// 저장에 성공한 다음 화면(게임 결과·저장된 방)으로 이동한다. 화면을 이미 떠났으면 이동을 취소한다.
export function useAfterLocalSave() {
  const version = useRef(0);
  useEffect(() => () => { version.current++; }, []);
  return (done: () => void) => {
    const request = ++version.current;
    const saving = pending.length || pendingFree.length ? schedule() : undefined;
    if (saving) void saving.then(completed => { if (completed && version.current === request) done(); });
    else done();
  };
}

function changeStored(change: Change) {
  sync();
  const next = change(current);
  if (next === current) return false;
  current = next;
  pending.push(change);
  schedule();
  publish();
  return true;
}

function update(input: Patch) {
  const wasOnboarding = !current.onboarded;
  const resolve = (state: State) => typeof input === "function" ? input(state) : input;
  let durable = resolve;
  if (overlay) {
    const entries = Object.entries(resolve(shown));
    // 공유 보상 색상은 실제로 받기 전까지 자유 모드에서만 입어 본다.
    const previewColor = !current.hiddenColor && entries.some(([name, value]) => name === "color" && value === hiddenColor);
    if (!previewColor && entries.some(([name]) => name === "color")) delete overlay.color;
    const isProgress = ([name]: [string, unknown]) => name === "color" ? previewColor :
      !(unlocked && (name === "room" || name === "equipped")) && progressKeys.includes(name as keyof State);
    overlay = { ...overlay, ...Object.fromEntries(entries.filter(isProgress)) };
    if (!unlocked && entries.some(([key]) => key === "room" || key === "equipped")) {
      writeRoom(true, { equipped: overlay.equipped ?? [], room: overlay.room });
    }
    if (entries.every(isProgress)) return publish();
    durable = state => Object.fromEntries(Object.entries(resolve(state)).filter(entry => !isProgress(entry)));
  }
  sync();
  if (queueSettings(durable(current), wasOnboarding, journals)) {
    resume();
    return;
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

export function finish(game: Game, id: string, result: Outcome, onRecorded?: (before: State, after: State) => void) {
  if (overlay) {
    // 화면에 보이는 별 48개가 첫 성공·최고점 판정에 섞이지 않도록 실제 기록으로 계산한다.
    sync();
    const before = { ...current, ...free };
    const play = (state: State) => recordRun(state, game, id, result);
    const next = play(before);
    if (next === before) return false;
    free = gameRecords(next);
    pendingFree.push(play);
    schedule();
    publish();
    return true;
  }
  if (!onRecorded) return changeStored(state => recordRun(state, game, id, result));
  // 다른 탭의 저장을 반영해 다시 계산되면 마지막 판정만 한 번 전달한다.
  let notify: (() => void) | undefined;
  const changed = changeStored(state => {
    const next = recordRun(state, game, id, result);
    notify = next === state ? undefined : () => onRecorded(state, next);
    return next;
  });
  if (changed && scheduled) void scheduled.then(saved => { if (saved) notify?.(); });
  else if (changed) notify?.();
  return changed;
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

// 진행이 아니라 안내를 봤는지만 남기므로 "자유 모드"를 켠 동안에도 저장한다.
export function seeGuide(code: string) {
  if (!shown.guided?.includes(code)) update(state => ({ guided: [...new Set([...(state.guided ?? []), code])] }));
}

export function setOpenAll(value: boolean) {
  sync();
  if (!unlocked) rememberMode(value);
  overlay = value ? preview() : undefined;
  publish();
}

function makeSnapshot() {
  return { state: shown, update, openAll: !!overlay, actualBest: overlay ? free.best : current.best, ...progress(shown, !!overlay) };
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
