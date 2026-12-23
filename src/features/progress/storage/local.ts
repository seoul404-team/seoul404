import { games, maxStars } from "../../games";
import { migrateGuestName } from "../model/guestName";
import { initialState, progress } from "../model/progress";
import { groupShapes, type State } from "../model/types";

const key = "seoul404:local-v8:1";

function strings(values?: string[]) {
  return Array.isArray(values) ? [...new Set(values.filter((v) => typeof v === "string" && v))] : [];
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
  state.equipped = strings(raw.equipped);
  if (raw.recentSearches) state.recentSearches = strings(raw.recentSearches);

  // 이전 버전에는 컷툰 완료 표시가 없다. 이어서 플레이한 기록이 있는 챕터만 이관한다.
  state.viewedChapters = Array.isArray(raw.viewedChapters)
    ? raw.viewedChapters
    : games
        .filter((g) => g.chapter > 1 && g.code.endsWith("-1") && (raw.best?.[g.code] ?? 0) > 0)
        .map((g) => g.chapter - 1);
  state.best = {};
  for (const { code } of games) {
    const stars = raw.best?.[code];
    if (stars !== undefined && Number.isInteger(stars) && stars >= 0 && stars <= 3)
      state.best[code] = stars;
  }

  const { canPlay, stamps, pendingChapter } = progress(state);
  state.viewedChapters = stamps.filter((c) => c !== pendingChapter && state.viewedChapters?.includes(c));
  state.plays = {};
  state.highs = {};
  let outOfOrder = false;
  for (const { code } of games) {
    const plays = raw.plays?.[code];
    const high = raw.highs?.[code];
    if (!canPlay(code)) {
      if (state.best[code] || plays || high) outOfOrder = true;
      delete state.best[code];
      continue;
    }
    if (plays !== undefined && Number.isSafeInteger(plays) && plays >= 0) state.plays[code] = plays;
    if (high !== undefined && Number.isSafeInteger(high) && high >= 0) state.highs[code] = high;
  }
  state.runs = Array.isArray(raw.runs)
    ? raw.runs
        .filter(
          (r) =>
            r &&
            typeof r.id === "string" &&
            canPlay(r.code) &&
            Number.isInteger(r.stars) &&
            r.stars >= 0 &&
            r.stars <= (state.best[r.code] ?? 0) &&
            Number.isSafeInteger(r.score) &&
            r.score >= 0 &&
            typeof r.unit === "string" &&
            Number.isInteger(r.total) &&
            r.total >= 0 &&
            r.total <= maxStars,
        )
        .slice(0, 50)
    : [];
  // 자유 선택 시절의 건너뛴 기록은 별도 보관하고 이후 단계가 저절로 열리지 않게 한다.
  if (outOfOrder) {
    try {
      const archive = key + ":before-fow";
      if (!localStorage.getItem(archive)) {
        const { best, plays, highs, runs } = raw;
        localStorage.setItem(archive, JSON.stringify({ best, plays, highs, runs }));
      }
    } catch {
      /* 저장 공간이 부족해도 유효한 기록은 계속 사용한다. */
    }
  }
  return state;
}

export function load(): State {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      // 이전 구현이 단순 열람으로 잘못 만든 discovered 기록은 폐기한다.
      // 게임 성공 기록, 저장 장소 및 나머지 상태는 유지한다.
      const { discovered: legacyDiscovery, ...stored } = JSON.parse(raw);
      const state = restore(stored);
      if (legacyDiscovery !== undefined || state.nickname !== stored.nickname)
        save({ ...stored, nickname: state.nickname });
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
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    /* 메모리로 계속 진행 */
  }
}
