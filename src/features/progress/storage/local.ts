import { isPopoBackground } from "../../../shared/assets/popo";
import { chapters, gameCodes } from "../../games";
import { migrateGuestName } from "../model/guestName";
import { initialState } from "../model/progress";
import { groupShapes, type State } from "../model/types";

import { storageKey } from "./key";
export { storageKey };
let lastRead: string | null = null;
// 게임 번호를 바꾸기 전의 저장 칸. 게임 기록은 읽지 않고 이름·저장 장소·설정만 한 번 옮긴 뒤 지운다.
const retiredKey = "seoul404:local-v8:1";

function strings(values?: string[]) {
  return Array.isArray(values) ? [...new Set(values.filter((v) => typeof v === "string" && v))] : [];
}

type Wardrobe = Pick<State, "room" | "equipped">;
const roomKey = (free: boolean) => storageKey + (free ? ":room:free" : ":room:explore");
const inMemory = new Map<string, Wardrobe>();

// 같은 탭의 새로고침은 이어서 편집하고, 새 세션은 모드별 초기 방에서 시작한다.
export function readRoom(free: boolean): Wardrobe {
  const key = roomKey(free);
  const empty = { equipped: [], room: undefined };
  try {
    if (inMemory.has(key)) return inMemory.get(key)!;
    const raw = sessionStorage.getItem(key);
    if (!raw) return empty;
    const { equipped, room } = JSON.parse(raw);
    return { equipped: strings(equipped), room: room?.props ? room : undefined };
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
  state.saved = strings(raw.saved);
  state.saveGroups = Array.isArray(raw.saveGroups) ? raw.saveGroups.filter(g =>
    g && typeof g.id === "string" && typeof g.name === "string" && g.name.trim() &&
    g.name.length <= 20 && typeof g.memo === "string" && g.memo.length <= 50 && groupShapes.includes(g.shape)
  ) : [];
  state.savedIn = Object.fromEntries(state.saved.flatMap(id => {
    const group = raw.savedIn?.[id];
    return typeof group === "string" ? [[id, group]] : [];
  }));
  const session = readRoom(false);
  state.equipped = session.equipped;
  if (session.room) state.room = session.room;
  else delete state.room;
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
  if (raw.guided) state.guided = gameCodes.filter((code) => strings(raw.guided).includes(code));
  state.best = {};
  for (const code of gameCodes) {
    const stars = raw.best?.[code];
    if (stars !== undefined && Number.isInteger(stars) && stars >= 0 && stars <= 3)
      state.best[code] = stars;
  }

  // 게임은 어떤 순서로도 할 수 있으므로 건너뛴 기록도 그대로 둔다.
  state.plays = {};
  state.highs = {};
  for (const code of gameCodes) {
    const plays = raw.plays?.[code];
    const high = raw.highs?.[code];
    if (plays !== undefined && Number.isSafeInteger(plays) && plays >= 0) state.plays[code] = plays;
    if (high !== undefined && Number.isSafeInteger(high) && high >= 0) state.highs[code] = high;
  }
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

function withoutGames(old: Partial<State> & { discovered?: unknown }): Partial<State> {
  const { best, plays, highs, runs, viewedChapters, talked, watched, equipped, room, discovered, ...profile } = old;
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
    if (event.key === storageKey || additionalKey(event.key)) sync();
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
    if (raw) {
      const stored = JSON.parse(raw);
      const state = restore(stored);
      lastRead = raw;
      // 예전 영구 저장본의 방만 비우고 프로필과 게임 기록은 그대로 둔다.
      if (state.nickname !== stored.nickname || stored.room || stored.equipped?.length) {
        save({ ...stored, nickname: state.nickname, equipped: state.equipped, room: state.room });
      }
      return state;
    }
    const retired = localStorage.getItem(retiredKey);
    if (retired) {
      const state = restore(withoutGames(JSON.parse(retired)));
      const raw = JSON.stringify({ ...state, equipped: [], room: undefined });
      localStorage.setItem(storageKey, raw);
      lastRead = raw;
      localStorage.removeItem(retiredKey);
      return state;
    }
  } catch {
    /* 비공개 환경에서는 이 탭의 메모리만 사용 */
  }
  const empty = initialState();
  save(empty);
  return empty;
}

export function save(state: State) {
  writeRoom(false, state);
  try {
    const raw = JSON.stringify({ ...state, equipped: [], room: undefined });
    localStorage.setItem(storageKey, raw);
    lastRead = raw;
    return true;
  } catch {
    return false;
  }
}
