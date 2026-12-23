import { guestName } from "./guestName";
import { chapters, games, type Game } from "../../games";
import { type Run, type Score, type State } from "./types";

export function initialState(nickname = guestName()): State {
  return {
    viewedChapters: [],
    best: {},
    plays: {},
    highs: {},
    saved: [],
    savedIn: {},
    saveGroups: [],
    nickname,
    color: 0,
    language: "한국어",
    country: "",
    sound: true,
    location: false,
    linked: "",
    equipped: [],
    started: new Date().toISOString(),
    onboarded: false,
    gift: false,
    runs: [],
  };
}

// V8 5-2, 5-14, 5-15. 보너스 두 편은 본편의 선행 조건에 포함되지 않는다.
const main = games.filter((game) => game.chapter > 0);
const bonus = games.filter((game) => !game.chapter);

export function progress(state: State) {
  const available = new Set<string>(bonus.map((game) => game.code));
  const cleared = (code: string, minimum = 1) => available.has(code) && (state.best[code] ?? 0) >= minimum;
  const stamps: number[] = [];
  let pendingChapter: number | undefined;

  for (const [i, game] of main.entries()) {
    available.add(game.code);
    if (!cleared(game.code)) break;
    if (main[i + 1]?.chapter === game.chapter) continue;
    stamps.push(game.chapter);
    if (game.chapter < chapters.length && !state.viewedChapters?.includes(game.chapter)) {
      pendingChapter = game.chapter;
      break;
    }
  }

  const canPlay = (code: string) => available.has(code);
  const won = games.filter((game) => cleared(game.code));
  const stars = won.reduce((n, game) => n + state.best[game.code], 0);
  const next = games.find((game) => !cleared(game.code))?.code ?? games[0].code;
  return { cleared, canPlay, pendingChapter, stars, completed: won.length, stamps, next };
}

export function viewChapter(state: State, chapter: number): State {
  if (progress(state).pendingChapter !== chapter) return state;
  return { ...state, viewedChapters: [...(state.viewedChapters ?? []), chapter] };
}

export function recordRun(state: State, game: Game, id: string, result: Score): State {
  if (!progress(state).canPlay(game.code) || state.runs.some((r) => r.id === id)) return state;
  if (
    !Number.isInteger(result.stars) ||
    result.stars < 0 ||
    result.stars > 3 ||
    !Number.isSafeInteger(result.score) ||
    result.score < 0
  )
    return state;
  const { code, chapter } = game;
  const first = result.stars > 0 && !state.best[code];
  const delta = Math.max(0, result.stars - (state.best[code] ?? 0));
  const record = result.score > (state.highs[code] ?? 0);
  const updated = {
    ...state,
    best: { ...state.best, [code]: (state.best[code] ?? 0) + delta },
    plays: { ...state.plays, [code]: (state.plays[code] ?? 0) + 1 },
    highs: { ...state.highs, [code]: Math.max(result.score, state.highs[code] ?? 0) },
  };
  const { stars, stamps, completed } = progress(updated);
  const run: Run = {
    ...result,
    id,
    code,
    first,
    record,
    delta,
    total: stars,
    chapterClear: first && stamps.includes(chapter),
    complete: first && completed === games.length,
  };
  return { ...updated, runs: [run, ...state.runs.slice(0, 49)] };
}
