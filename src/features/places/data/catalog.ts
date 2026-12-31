import { useEffect, useSyncExternalStore } from "react";
import { gameByCode, games, type Game, type GameCode } from "../../games";
import { fetchDiscoveryRules, type DiscoveryRule } from "../api/discoveryRules";
import snapshot from "./places.snapshot.json";
import { staticData } from "../../../shared/api/static";
import { graphql } from "../../../shared/api/graphql";

export const areas = ["namsan", "mangwon", "gangnam", "seongsu", "euljiro"];
export const filters = ["전체", "먹거리", "카페/바", "볼거리", "산책", "숨은 명소", "저장한 곳"];

export type Place = {
  id: string;
  name: string;
  area: string;
  category: string;
  tags: string[];
  hint: string;
  info: string;
  thumb: string;
  wide?: string;
  directions: string;
  game?: GameCode;
  minStars?: number;
  hours?: string;
  summary?: string;
  location?: string;
  tip?: string;
  guide?: string;
  price?: string;
  mapUrl: string;
  visitOnHold: boolean;
  lockedThumb?: string;
};

type PlaceRow = (typeof snapshot)[number];

// 지도에서 선택한 핀은 첫 프레임에 바로 보이도록 작은 썸네일을 포함한다.
const pins = import.meta.glob<string>("/public/v8/pixels/*.webp", {
  eager: true, query: "?inline", import: "default",
});
export const placeArtSrc = (path: string) => pins["/public/" + path.slice(import.meta.env.BASE_URL.length)] ?? path;
export const placePlaceholder = "/v8/profile/Pin.svg";
const art = (file: string) => {
  const path = `/v8/pixels/${file}.webp`;
  return Object.hasOwn(pins, "/public/" + path.slice(import.meta.env.BASE_URL.length)) ? path : undefined;
};

// 첫 화면과 오프라인에서 사용하는 3916:30044–30364의 보조 분류.
const secondaryTags: Record<string, string> = {
  "market-shinheung": "먹거리", bakery: "먹거리",
  piknic: "볼거리", "huam-art": "볼거리", dasan: "볼거리",
  hanok: "산책", cable: "산책", stair: "산책", jamdubong: "산책",
};

// 잠긴 장소의 안내 문구는 번역과 함께 앱에서 관리한다. DB에 남은 이전 문구로 되돌아가지 않게 한다.
const lockHints = new Map(snapshot.map(row => [row.id, row.lock_hint]));
// 팁은 번역과 한 벌이라 앱의 문구를 쓴다. 앱에 없는 장소만 DB 문구를 보여 준다.
const tips = new Map(snapshot.map(row => [row.id, row.tip]));

function toPlace(row: PlaceRow, rule?: DiscoveryRule): Place {
  const category = row.kind.split(" · ")[0];
  const game = gameByCode(row.unlock_game_code)?.code;
  return {
    id: row.id,
    area: row.area_id,
    name: row.name,
    category,
    tags: [...new Set([category, ...(rule?.tags ?? [secondaryTags[row.id]]).filter(Boolean)])],
    minStars: rule?.min_stars ?? (row.id === "ilmi" && game === "1-1" ? 3 : 1),
    hint: lockHints.get(row.id) ?? row.lock_hint ?? row.summary,
    info: row.kind + " · " + row.summary,
    thumb: art(row.id) ?? placePlaceholder,
    wide: art(row.id + "-wide"),
    lockedThumb: art(row.id + "-locked"),
    directions: row.directions,
    game,
    hours: row.opening_hours,
    summary: row.summary,
    location: row.kind,
    tip: tips.get(row.id) ?? row.tip,
    price: row.representative_price,
    mapUrl: row.map_url,
    visitOnHold: row.opening_hours === "현재 영업 여부 미확인",
    ...(row.id === "market" ? { guide: "cash" } : {}),
  };
}

// 장소 원본 스냅샷으로 즉시 표시하고, 연결에 성공하면 DB 결과 전체로 교체합니다.
const fixedRules = new Map(staticData?.rules.map(rule => [rule.id, rule]));
export let places: Place[] = snapshot.map(row => toPlace(row, fixedRules.get(row.id)));
const indexPlaces = (list: Place[]) => new Map(list.map(place => [place.id, place]));
let placesById = indexPlaces(places);
export const byId = (id: string) => placesById.get(id);

export let catalogSource: "snapshot" | "supabase" = "snapshot";
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function usePlaces({ refresh = true } = {}) {
  useEffect(() => {
    if (refresh) void loadPlaces();
  }, [refresh]);
  return useSyncExternalStore(subscribe, () => places);
}

type Page = {
  placesCollection: {
    edges: { node: PlaceRow }[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
};
const query = `query TravelCatalogue($cursor: Cursor) {
  placesCollection(first: 100, after: $cursor, orderBy: [{area_id: AscNullsLast}, {sort_order: AscNullsLast}]) {
    edges { node { id area_id sort_order name kind opening_hours directions representative_price summary tip lock_hint unlock_game_code map_url } }
    pageInfo { hasNextPage endCursor }
  }
}`;

// 이전 배포나 캐시 응답에서도 삭제된 장소를 다시 표시하지 않는다.
const retiredPlaceIds = new Set(["euljiro-31", "euljiro-35"]);

// 해방촌 108계단은 을지로 챕터지만 여는 장소는 남산에 있다.
const unlockArea = (game: Game) => (game.code === "5-1" ? "namsan" : areas[game.chapter - 1]);

// 20261224170000_game_codes.sql 적용 전의 공개 목록은 이 7곳에서만 번호가 다르다.
// 같은 번호라도 장소가 다르면 변환하지 않고, 일부만 바뀐 목록은 거부한다.
const previousCodes = new Map([
  ["cliff", "1-4"],
  ["euljiro-28", "5-3"], ["euljiro-29", "5-3"], ["euljiro-30", "5-3"],
  ["euljiro-32", "5-1"], ["euljiro-33", "5-1"], ["euljiro-34", "5-1"],
]);

const recoded = new Map(snapshot.filter(row => previousCodes.has(row.id)).map(row => [row.id, row]));

function alignUnlockCodes(rows: PlaceRow[]): PlaceRow[] {
  const targets = rows.filter(row => recoded.has(row.id));
  if (targets.length !== previousCodes.size || targets.some(row => row.area_id !== recoded.get(row.id)?.area_id))
    throw new Error("Invalid place catalogue");
  if (targets.every(row => row.unlock_game_code === recoded.get(row.id)?.unlock_game_code)) return rows;
  if (!targets.every(row => row.unlock_game_code === previousCodes.get(row.id)))
    throw new Error("Invalid place catalogue");
  return rows.map(row => {
    const current = recoded.get(row.id);
    if (!current) return row;
    if (!row.unlock_game_code || !current.unlock_game_code) throw new Error("Invalid place catalogue");
    return { ...row, unlock_game_code: current.unlock_game_code };
  });
}

export async function fetchPlaceRows(): Promise<PlaceRow[]> {
  const received: PlaceRow[] = [];
  let cursor: string | null = null;
  do {
    const page: Page = await graphql<Page>(query, { variables: { cursor } });
    const collection = page.placesCollection;
    received.push(...collection.edges.map(({ node }) => node).filter(row => !retiredPlaceIds.has(row.id)));
    if (!collection.pageInfo.hasNextPage) break;
    if (!collection.pageInfo.endCursor || cursor === collection.pageInfo.endCursor)
      throw new Error("Invalid cursor");
    cursor = collection.pageInfo.endCursor;
  } while (cursor);
  const rows = alignUnlockCodes(received);
  const ids = new Set(rows.map((row) => row.id));
  // 빈 DB·불완전 응답·잘못된 해금 코드로 기존 실제 데이터가 사라지는 것을 방지합니다.
  if (
    ids.size !== rows.length ||
    snapshot.some((row) => !ids.has(row.id)) ||
    rows.some(
      (r) =>
        !areas.includes(r.area_id) ||
        !r.name ||
        !r.kind ||
        !r.map_url ||
        !/^https:\/\/(map\.naver\.com|naver\.me)\//.test(r.map_url) ||
        !!r.lock_hint !== !!r.unlock_game_code ||
        (r.unlock_game_code &&
          !games.some((g) => g.code === r.unlock_game_code && unlockArea(g) === r.area_id)),
    )
  ) {
    throw new Error("Invalid place catalogue");
  }
  return rows.sort(
    (a, b) => areas.indexOf(a.area_id) - areas.indexOf(b.area_id) || a.sort_order - b.sort_order,
  );
}
let loading: Promise<void> | undefined;
export function loadPlaces() {
  if (staticData) return Promise.resolve();
  if (!loading)
    loading = Promise.all([fetchPlaceRows(), fetchDiscoveryRules().catch(() => undefined)])
      .then(([rows, rules]) => {
        places = rows.map((row) => toPlace(row, rules?.get(row.id)));
        placesById = indexPlaces(places);
        catalogSource = "supabase";
        listeners.forEach((notify) => notify());
      })
      .catch(() => {
        // 오프라인/권한 오류 시 검증된 장소 스냅샷을 사용하고 재시도할 수 있습니다.
        loading = undefined;
      });
  return loading;
}
