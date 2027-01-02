import { isPopoBackground } from "../../../shared/assets/popo";
import { chapters, gameCodes } from "../../games";
import { migrateGuestName } from "../model/guestName";
import { initialState } from "../model/progress";
import { groupShapes, type State } from "../model/types";

import { storageKey } from "./key";
export { storageKey };
let lastRead: string | null = null;
export const freeKey = storageKey + ":free";
let lastFree: string | null = null;
const modeKey = storageKey + ":mode";

export function freeOnThisTab() {
  // 새 탭은 자유 모드로 시작하고, 직접 선택한 탐사 모드는 새로고침 후에도 유지한다.
  try { return sessionStorage.getItem(modeKey) !== "explore"; }
  catch { return true; }
}

export function rememberMode(free: boolean) {
  try {
    sessionStorage.setItem(modeKey, free ? "free" : "explore");
  } catch { /* 저장 불가 시 현재 화면에서만 전환한다. */ }
}
// 게임 번호를 바꾸기 전의 저장 칸. 게임 기록은 읽지 않고 이름·저장 장소·설정만 한 번 옮긴 뒤 지운다.
const retiredKey = "seoul404:local-v8:1";

function strings(values?: string[]) {
  return Array.isArray(values) ? [...new Set(values.filter((v) => typeof v === "string" && v))] : [];
}

type Wardrobe = Pick<State, "room" | "equipped">;
const roomKey = (free: boolean) => storageKey + (free ? ":room:free" : ":room:explore");
const inMemory = new Map<string, Wardrobe>();

// 자유 모드만 탭에 저장한다. 이전 탐사 세션은 load()에서 한 번 옮길 때만 읽는다.
export function readRoom(free: boolean): Wardrobe {
  const key = roomKey(free);
  const empty = { equipped: [], room: undefined };
  try {
    if (inMemory.has(key)) return inMemory.get(key)!;
    const raw = sessionStorage.getItem(key);
    if (!raw) return empty;
    const { equipped, room } = JSON.parse(raw);
    const valid = room?.props && typeof room.props === "object" && !Array.isArray(room.props);
    return { equipped: strings(equipped), room: valid ? room : undefined };
  } catch {
    return empty;
  }
}

export function writeRoom(free: boolean, { equipped, room }: Wardrobe) {
  const key = roomKey(free);
  try {
    if (!room && !equipped.length) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify({ equipped, room }));
    inMemory.delete(key);
  } catch {
    inMemory.set(key, { equipped, room });
  }
}

function restore(raw: Partial<State>): State {
  const hasName =
    typeof raw.nickname === "string" &&
    raw.nickname.trim() &&
    (raw.nickname !== "게스트 여행자" || raw.nicknameEdited);
  const nickname = hasName ? raw.nickname : undefined;
  const defaults = initialState(nickname && !raw.nicknameEdited ? migrateGuestName(nickname) : nickname);
  const state = { ...defaults, ...raw, nickname: defaults.nickname };
  // 이전 버전에서 영상 도중 종료한 경우 계정 선택부터 이어간다.
  if (state.welcomeStep === "story") state.welcomeStep = state.onboarded || state.gift ? undefined : "guest";
  state.saved = strings(raw.saved);
  state.saveGroups = Array.isArray(raw.saveGroups) ? raw.saveGroups.filter(g =>
    g && typeof g.id === "string" && typeof g.name === "string" && g.name.trim() &&
    g.name.length <= 20 && typeof g.memo === "string" && g.memo.length <= 50 && groupShapes.includes(g.shape)
  ) : [];
  state.savedIn = Object.fromEntries(state.saved.flatMap(id => {
    const group = raw.savedIn?.[id];
    return typeof group === "string" ? [[id, group]] : [];
  }));
  const also = state.saved.flatMap(id => {
    const groups = strings(raw.savedAlso?.[id]);
    return groups.length ? [[id, groups]] : [];
  });
  if (also.length) state.savedAlso = Object.fromEntries(also);
  else delete state.savedAlso;
  if (raw.removedGroups) state.removedGroups = strings(raw.removedGroups);
  state.equipped = strings(raw.equipped);
  if (raw.hiddenColor !== true) delete state.hiddenColor;
  if (!isPopoBackground(raw.background)) delete state.background;

  const viewable = (chapter: unknown) =>
    Number.isInteger(chapter) && Number(chapter) >= 1 && Number(chapter) < chapters.length;
  state.viewedChapters = Array.isArray(raw.viewedChapters)
    ? [...new Set(raw.viewedChapters.filter(viewable))].sort()
    : [];
  for (const seen of ["talked", "watched"] as const)
    if (raw[seen]) state[seen] = Array.isArray(raw[seen])
      ? [...new Set(raw[seen].filter((c) => Number.isInteger(c) && c >= 1 && c <= chapters.length))]
      : [];
  if (raw.films) state.films = (["intro", "ending"] as const).filter((film) => strings(raw.films).includes(film));
  if (raw.guided) state.guided = [...gameCodes, "map"].filter((code) => strings(raw.guided).includes(code));
  state.best = {};
  for (const code of gameCodes) {
    const stars = raw.best?.[code];
    if (stars !== undefined && Number.isInteger(stars) && stars >= 0 && stars <= 3)
      state.best[code] = stars;
  }

  // 게임은 어떤 순서로도 할 수 있으므로 건너뛴 기록도 그대로 둔다.
  state.plays = {};
  state.highs = {};
  const feats: Record<string, number> = {};
  for (const code of gameCodes) {
    const plays = raw.plays?.[code];
    const high = raw.highs?.[code];
    if (plays !== undefined && Number.isSafeInteger(plays) && plays >= 0) state.plays[code] = plays;
    if (high !== undefined && Number.isSafeInteger(high) && high >= 0) state.highs[code] = high;
    const count = raw.feats?.[code];
    if (count !== undefined && Number.isSafeInteger(count) && count > 0) feats[code] = count;
  }
  if (Object.keys(feats).length) state.feats = feats;
  else delete state.feats;
  const days = chapters.flatMap((_, i) => {
    const day: unknown = raw.stampDays?.[i + 1];
    return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? [[i + 1, day]] : [];
  });
  if (days.length) state.stampDays = Object.fromEntries(days);
  else delete state.stampDays;
  state.runs = Array.isArray(raw.runs)
    ? raw.runs
        .filter(
          (r) =>
            r &&
            typeof r.id === "string" &&
            gameCodes.includes(r.code) &&
            Number.isInteger(r.stars) &&
            r.stars >= 0 &&
            r.stars <= (state.best[r.code] ?? 0) &&
            Number.isSafeInteger(r.score) &&
            r.score >= 0 &&
            typeof r.unit === "string" &&
            Number.isInteger(r.total) &&
            r.total >= 0 &&
            r.total <= gameCodes.length * 3,
        )
        .slice(0, 50)
    : [];
  return state;
}

// 자유 모드에서 실제로 플레이한 값만 저장한다. 전체 공개용 별과 프로필은 제외한다.
export function gameRecords({ best, plays, highs, feats, stampDays, runs }: State) {
  return { best, plays, highs, feats, stampDays, runs };
}

export function readFreeRecords() {
  try {
    const raw = localStorage.getItem(freeKey);
    if (raw === lastFree) return;
    const records = gameRecords(raw ? restore(JSON.parse(raw)) : initialState());
    lastFree = raw;
    return records;
  } catch { /* 읽기 실패 시 탭의 기록 유지 */ }
}

export function saveFreeRecords(records: ReturnType<typeof gameRecords>) {
  try {
    const raw = JSON.stringify(records);
    localStorage.setItem(freeKey, raw);
    lastFree = raw;
  } catch { /* 저장 불가 시 탭의 기록 유지 */ }
}

function withoutGames(old: Partial<State> & { discovered?: unknown }): Partial<State> {
  const { best, plays, highs, feats, stampDays, runs, viewedChapters, talked, watched, equipped, room, discovered, ...profile } = old;
  return profile;
}

// 동일한 저장본은 다시 파싱하지 않는다. 탭 간 확인에서는 초기화와 마이그레이션을 하지 않는다.
export function readChangedState(): State | undefined {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw || raw === lastRead) return;
    const restored = restore(JSON.parse(raw));
    lastRead = raw;
    return restored;
  } catch {
    // 저장소를 사용할 수 없으면 현재 탭의 상태를 유지한다.
  }
}

export function watchStoredState(sync: () => void, additionalKey: (key: string | null) => boolean) {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === freeKey || additionalKey(event.key)) sync();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", sync);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", sync);
  };
}

export function load(): State {
  try {
    const raw = localStorage.getItem(storageKey);
    const retired = raw ? null : localStorage.getItem(retiredKey);
    const stored = raw ? JSON.parse(raw) : retired ? withoutGames(JSON.parse(retired)) : undefined;
    const state = stored ? restore(stored) : initialState();
    lastRead = raw;

    // #108에서 탭에만 저장된 탐사 방을 옮긴다. 기존 방과 착용 목록이 우선이다.
    const legacy = state.room ? undefined : readRoom(false);
    if (legacy?.room) {
      state.room = legacy.room;
      if (!state.equipped.length) state.equipped = legacy.equipped;
    }
    if (raw && !legacy?.room && state.nickname === stored.nickname && stored.welcomeStep !== "story") return state;

    // 부분 저장본은 이름과 옮긴 방만 갱신하고 나머지 필드를 그대로 둔다.
    const next = raw ? { ...stored, nickname: state.nickname } : state;
    if (stored?.welcomeStep === "story") next.welcomeStep = state.welcomeStep;
    if (legacy?.room) Object.assign(next, { room: state.room, equipped: state.equipped });
    if (save(next)) {
      try {
        if (retired) localStorage.removeItem(retiredKey);
        if (legacy?.room) sessionStorage.removeItem(roomKey(false));
      } catch {
        // 원본 정리가 차단돼도 방금 저장한 v9 상태를 사용한다.
      }
    }
    return state;
  } catch {
    // 읽기에 실패한 저장본을 초기값으로 덮어쓰지 않는다.
    return initialState();
  }
}

export function save(state: State) {
  try {
    const raw = JSON.stringify(state);
    localStorage.setItem(storageKey, raw);
    lastRead = raw;
    return true;
  } catch {
    return false;
  }
}
