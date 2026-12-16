// 샘플 2개만 사용하는 경로 검증용 구현. 인증·보상 검증을 대체하지 않습니다.
import type { Services } from "../app/services";
import type { Landing } from "../features/onboarding/api/session";
import type { Run } from "../features/games/model/run";
import type { Place } from "../features/places/api/place";
import type { Card } from "../features/collection/api/cards";
const examples = [
  {
    chapterId: "namsan",
    area: "남산",
    gameId: "g1",
    game: "끝없는 남산",
    placeId: "p1",
    place: "전망 쉼터",
    item: "별 배지",
    hint: "계단 위의 쉼터",
    category: "산책",
  },
  {
    chapterId: "mangwon",
    area: "망원동",
    gameId: "g2",
    game: "시장 카드 뒤집기",
    placeId: "p2",
    place: "꿀호떡 골목",
    item: "호떡 쿠션",
    hint: "달콤한 간식이 있는 길",
    category: "먹거리",
  },
];
const key = "seoul404.router.demo.v2";
type Data = { landing: Landing | null; runs: Run[] };
export function createDemoServices(
  store?: Pick<Storage, "getItem" | "setItem">,
): Services {
  const raw = store?.getItem(key);
  const state: Data = raw ? JSON.parse(raw) : { landing: null, runs: [] };
  function save() {
    store?.setItem(key, JSON.stringify(state));
  }
  const cleared = (id: string) =>
    state.runs.some((r) => r.gameId === id && r.stars > 0);
  const unlocked = (index: number) =>
    index === 0 || cleared(examples[index - 1].gameId);
  const spot = (x: (typeof examples)[number]) => ({
    id: x.placeId,
    title: cleared(x.gameId) ? x.place : x.hint,
    category: x.category,
  });
  const market = { id: "p0", title: "망원시장", category: "먹거리" };
  return {
    session: {
      landing: async () => state.landing,
      complete: async (landing) => {
        state.landing = landing;
        save();
      },
    },
    discover: {
      catalog: async () => ({
        districts: examples.map((x) => ({
          id: x.chapterId,
          title: x.area,
          places: x.chapterId === "mangwon" ? [market, spot(x)] : [spot(x)],
        })),
        places: [market, ...examples.map(spot)],
        courses: [
          {
            id: "c1",
            title: "망원동 산책",
            places: [market, spot(examples[1])],
          },
        ],
        guides: [
          {
            id: "transit",
            title: "교통카드",
            body: "여행 가이드 상세 화면입니다.",
          },
        ],
      }),
    },
    places: {
      getPlace: async (id): Promise<Place | null> => {
        if (id === market.id)
          return {
            kind: "public",
            id,
            name: market.title,
            description: "처음부터 공개된 장소입니다.",
          };
        const x = examples.find((v) => v.placeId === id);
        if (!x) return null;
        return cleared(x.gameId)
          ? {
              kind: "unlocked",
              id,
              name: x.place,
              description: "게임으로 열린 장소입니다.",
            }
          : { kind: "locked", id, hint: x.hint, gameId: x.gameId };
      },
    },
    explore: {
      chapters: async () =>
        examples.map((x, i) => ({
          id: x.chapterId,
          name: x.area,
          open: unlocked(i),
          cleared: cleared(x.gameId),
          games: [{ id: x.gameId, name: x.game }],
        })),
    },
    games: {
      game: async (id) => {
        const i = examples.findIndex((x) => x.gameId === id);
        return i < 0
          ? null
          : {
              id,
              name: examples[i].game,
              open: unlocked(i),
              chapterId: examples[i].chapterId,
            };
      },
      run: async (id) => state.runs.find((r) => r.id === id) ?? null,
      submit: async ({ gameId, runId, success }) => {
        const existing = state.runs.find((r) => r.id === runId);
        if (existing) {
          if (existing.gameId !== gameId || existing.stars > 0 !== success)
            throw new Response("Conflict", { status: 409 });
          return existing;
        }
        const i = examples.findIndex((x) => x.gameId === gameId);
        if (i < 0 || !unlocked(i))
          throw new Response("Forbidden", { status: 403 });
        const x = examples[i];
        const run = {
          id: runId,
          gameId,
          chapterId: x.chapterId,
          placeId: x.placeId,
          stars: success ? 1 : 0,
          chapterCleared: success || cleared(gameId),
          firstClear: success && !cleared(gameId),
        };
        state.runs.push(run);
        save();
        return run;
      },
    },
    collection: {
      cards: async () =>
        examples
          .filter((x) => cleared(x.gameId))
          .flatMap((x): Card[] => [
            { id: x.placeId, kind: "place", title: x.place },
            { id: x.gameId, kind: "item", title: x.item },
          ]),
    },
    ending: {
      endingOpen: async () => examples.every((x) => cleared(x.gameId)),
    },
  };
}
