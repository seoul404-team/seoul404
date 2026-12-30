import { guestName } from "./guestName";
import { chapters, gameByCode, games, type Game } from "../../games";
import { type Outcome, type Run, type State } from "./types";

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

// "자유 모드"를 켠 동안 내 기록 위에 덮어 보여 줄 값. 저장하지 않는다.
export const everythingOpen = (): Partial<State> => ({
  best: Object.fromEntries(games.map((game) => [game.code, 3])),
  viewedChapters: chapters.slice(1).map((_, i) => i + 1),
});

export function progress(state: State) {
  const cleared = (code: string, minimum = 1) =>
    !!gameByCode(code) && (state.best[code] ?? 0) >= minimum;
  const stamps = chapters
    .map((_, i) => i + 1)
    .filter((chapter) => games.every((game) => game.chapter !== chapter || cleared(game.code)));
  const pendingChapter = stamps.find((chapter) => hasNewStory(state, chapter));
  const won = games.filter((game) => cleared(game.code));
  // 동네의 게임을 모두 깨면 다음 동네의 안개가 걷힌다. 예전에 뒤쪽 게임을 깬 기록이 있으면 그 동네까지 열어 둔다.
  let openChapter = 1;
  while (openChapter < chapters.length && (stamps.includes(openChapter) || won.some((game) => game.chapter > openChapter)))
    openChapter++;
  const canPlay = (code: string) => (gameByCode(code)?.chapter ?? Infinity) <= openChapter;
  const stars = won.reduce((n, game) => n + state.best[game.code], 0);
  const left = games.filter((game) => !cleared(game.code));
  const next = (left.find((game) => canPlay(game.code)) ?? left[0] ?? games[0]).code;
  // 방금 한 게임 뒤에 남은 게임을 먼저 권하고, 없으면 처음부터 찾는다.
  const nextAfter = (code: string) => {
    const from = games.findIndex((game) => game.code === code);
    return games.slice(from + 1).find((game) => !cleared(game.code) && canPlay(game.code))?.code ?? next;
  };
  return { cleared, canPlay, openChapter, pendingChapter, stars, completed: won.length, stamps, next, nextAfter };
}

const hasNewStory = (state: State, chapter: number) =>
  chapter < chapters.length && !state.viewedChapters?.includes(chapter);

export function viewChapter(state: State, chapter: number): State {
  if (!progress(state).stamps.includes(chapter) || !hasNewStory(state, chapter)) return state;
  return { ...state, viewedChapters: [...(state.viewedChapters ?? []), chapter] };
}

const localDay = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");

export function recordRun(state: State, game: Game, id: string, { feats = 0, ...result }: Outcome, now = new Date()): State {
  if (!gameByCode(game.code) || state.runs.some((r) => r.id === id)) return state;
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
    ...(feats > 0 ? { feats: { ...state.feats, [code]: (state.feats?.[code] ?? 0) + feats } } : {}),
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
  const stampDays = run.chapterClear ? { stampDays: { ...state.stampDays, [chapter]: localDay(now) } } : {};
  return { ...updated, ...stampDays, runs: [run, ...state.runs.slice(0, 49)] };
}
