import { useSyncExternalStore } from "react";

export const chapters = ["남산", "망원동", "강남", "성수", "을지로"];
// V8 번호는 원본 게임 엔진의 내부 ID와 별개다. 미확정 보상은 로컬 시연용.
export const games = [
  ["1-1", "끝없는 남산", "자물쇠", "일미집", "발판을 밟으며 남산 위로 올라가요"],
  ["1-2", "남산 돈까스", "돈까스 접시", "다산성곽길", "튀김이 노릇하게 익었을 때 꺼내요"],
  ["1-3", "케이블카 내려가기", "케이블카", "진소아", "장애물을 피해 케이블카를 내려요"],
  ["1-4", "해방촌 108계단", "계단 블록", "후암동 108계단", "비둘기 떼를 피해 계단을 올라요"],
  ["2-1", "시장 카드 뒤집기", "호떡 쿠션", "꿀호떡 골목", "같은 그림 두 장을 찾아요"],
  ["2-2", "한강 라면", "한강 라면", "강 보며 쉬는 자리", "주문대로 라면 재료를 넣어요"],
  ["2-3", "한강 드론쇼", "드론", "한강 야경 명소", "톡톡 눌러서 드론을 띄워요"],
  ["3-1", "코엑스 길 건너기", "신호등", "코엑스", "차를 피해 앞으로 가요"],
  ["3-2", "별마당 책 쌓기", "책장", "별마당 도서관", "책을 맞춰 높이 쌓아요"],
  ["4-1", "서울숲 따릉이", "따릉이", "서울숲", "사람을 피해 자전거를 타요"],
  ["4-2", "지구 예절 시험", "OX 팻말", "연무장길", "맞으면 O, 틀리면 X를 골라요"],
  ["4-3", "팝업 줄 서기", "쇼핑백", "성수 팝업 거리", "새치기를 막고 입장해요"],
  ["5-1", "달고나 뽑기", "달고나", "익선동", "선을 따라 모양을 오려요"],
  ["5-2", "을지로 야장 먹방", "포장마차", "을지로 노가리 골목", "음식은 받고 쓰레기는 피해요"],
  ["5-3", "청계천 소원 동전", "소원 동전", "청계천", "소원 과녁에 동전을 던져요"],
  ["bonus-1", "막차 잡기", "교통카드", "", "지하철을 갈아타고 성수까지 달려요"],
  ["bonus-2", "시장 재료 다듬기", "도마", "", "날아오는 음식을 손가락으로 그어서 잘라요"],
].map(([code, name, item, place, tip]) => ({
  code,
  name,
  item,
  place,
  tip,
  chapter: Number(code[0]) || 0,
}));
export type Game = (typeof games)[number];
export type Score = { stars: number; score: number; unit: string };
export type Run = Score & {
  id: string;
  code: string;
  first: boolean;
  delta: number;
  total: number;
  chapterClear: boolean;
  complete: boolean;
  record: boolean;
};
export type State = {
  trip?: { start: string; end: string };
  best: Record<string, number>;
  plays: Record<string, number>;
  highs: Record<string, number>;
  saved: string[];
  nickname: string;
  color: number;
  language: string;
  country: string;
  sound: boolean;
  location: boolean;
  linked: string;
  equipped: string[];
  started: string;
  onboarded: boolean;
  gift: boolean;
  runs: Run[];
};
const key = "seoul404:local-v8:1";
export function initialState(): State {
  return {
    best: {},
    plays: {},
    highs: {},
    saved: [],
    nickname: "게스트 여행자",
    color: 0,
    language: "한국어",
    country: "대한민국",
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

export function progress(state: State) {
  const cleared = (code: string) => (state.best[code] ?? 0) > 0;
  const stars = games.reduce((n, g) => n + (state.best[g.code] ?? 0), 0);
  const completed = games.filter((g) => cleared(g.code)).length;
  const stamps = chapters
    .map((_, i) => i + 1)
    .filter((i) => games.filter((g) => g.chapter === i).every((g) => cleared(g.code)));
  const next = games.find((g) => !cleared(g.code))?.code ?? games[0].code;
  return { cleared, stars, completed, stamps, next };
}

export function recordRun(state: State, game: Game, id: string, result: Score): State {
  if (state.runs.some((r) => r.id === id)) return state;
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

function load(): State {
  const empty = initialState();
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...empty, ...JSON.parse(raw) };
    localStorage.setItem(key, JSON.stringify(empty));
  } catch {
    /* 비공개 환경에서는 이 탭의 메모리만 사용 */
  }
  return empty;
}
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
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {
    /* 메모리로 계속 진행 */
  }
  listeners.forEach((fn) => fn());
}
export function finish(game: Game, id: string, result: Score) {
  update(recordRun(current, game, id, result));
}
export function useGameStore() {
  const state = useSyncExternalStore(subscribe, () => current);
  return { state, update, ...progress(state) };
}
