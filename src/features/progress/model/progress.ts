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

// 설치 앱과 모바일 브라우저는 마우스를 연결해도 열린다. 실제 획득 기록은 바꾸지 않는다.
export function opensEverything() {
  const device = globalThis.navigator as (Navigator & {
    standalone?: boolean;
    userAgentData?: { mobile?: boolean };
  }) | undefined;
  return !!globalThis.matchMedia?.("(pointer: coarse)").matches ||
    !!globalThis.matchMedia?.("(display-mode: standalone)").matches ||
    device?.standalone === true || device?.userAgentData?.mobile === true ||
    /Android|iPhone|iPod|iPad/i.test(device?.userAgent ?? "") ||
    (device?.platform === "MacIntel" && device.maxTouchPoints > 1);
}

// cleared·stars·stamps는 실제 기록이고, opened·canPlay·openChapter는 지금 열려 있는지다.
export function progress(state: State, unlocked = false) {
  const cleared = (code: string, minimum = 1) =>
    !!gameByCode(code) && (state.best[code] ?? 0) >= minimum;
  const stamps = chapters
    .map((_, i) => i + 1)
    .filter((chapter) => games.every((game) => game.chapter !== chapter || cleared(game.code)));
  const pendingChapter = stamps.find((chapter) => hasNewStory(state, chapter));
  const won = games.filter((game) => cleared(game.code));
  // 동네의 게임을 모두 깨면 다음 동네의 안개가 걷힌다. 예전에 뒤쪽 게임을 깬 기록이 있으면 그 동네까지 열어 둔다.
  let openChapter = unlocked ? chapters.length : 1;
  while (openChapter < chapters.length && (stamps.includes(openChapter) || won.some((game) => game.chapter > openChapter)))
    openChapter++;
  const opened = (code: string, minimum = 1) => unlocked ? !!gameByCode(code) : cleared(code, minimum);
  const canPlay = (code: string) => (gameByCode(code)?.chapter ?? Infinity) <= openChapter;
  const stars = won.reduce((n, game) => n + state.best[game.code], 0);
  const left = games.filter((game) => !cleared(game.code));
  const next = (left.find((game) => canPlay(game.code)) ?? left[0] ?? games[0]).code;
  // 방금 한 게임 뒤에 남은 게임을 먼저 권하고, 없으면 처음부터 찾는다.
  const nextAfter = (code: string) => {
    const from = games.findIndex((game) => game.code === code);
    return games.slice(from + 1).find((game) => !cleared(game.code) && canPlay(game.code))?.code ?? next;
  };
  return { cleared, opened, unlocked, canPlay, openChapter, pendingChapter, stars, completed: won.length, stamps, next, nextAfter };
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
