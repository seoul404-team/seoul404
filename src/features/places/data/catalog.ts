import { useSyncExternalStore } from "react";
import { games, type GameCode } from "../../games";
import snapshot from "./places.snapshot.json";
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
  directions: string;
  game?: GameCode;
  clue?: string;
  preview?: string;
  cover?: string;
  hours?: string;
  detailHours?: string;
  access?: string;
  summary?: string;
  location?: string;
  reason?: string;
  tip?: string;
  guide?: string;
  price?: string;
  mapUrl: string;
  visitOnHold: boolean;
  lockedThumb?: string;
};

export type PlaceRow = (typeof snapshot)[number];

// 장소 아이콘은 place_pixel_icons의 로컬 사본을 사용해 목록에 사진 요청이 발생하지 않게 한다.
const images = new Set(
  Object.keys(import.meta.glob("/public/v8/{travel,discover,places,pixels}/*.webp")).map((p) => p.slice("/public".length)),
);
export const placePlaceholder = "/v8/profile/Pin.svg";
const art = (file: string, folder = "travel") => {
  const path = `/v8/${folder}/${file}.webp`;
  return images.has(path) ? path : undefined;
};

// V8에서 이미 사용하던 원화와 썸네일의 파일명이 DB의 장소 ID와 다른 경우를 연결합니다.
function artwork(id: string) {
  const original = art(id) ?? (id === "forest" ? art("forest-art") : art(id, "places"));
  const fallback = original ?? art(id, "discover") ?? placePlaceholder;
  return {
    thumb: art(id, "pixels") ?? art(id, "discover") ?? art(id) ?? placePlaceholder,
    preview: art(id + "-preview") ?? fallback,
    cover: art(id + "-banner") ?? fallback,
  };
}

export function toPlace(row: PlaceRow): Place {
  const category = row.kind.split(" · ")[0];
  const game = games.find((g) => g.code === row.unlock_game_code)?.code;
  return {
    id: row.id,
    area: row.area_id,
    name: row.name,
    category,
    tags: [category],
    hint: row.lock_hint ?? row.summary,
    info: row.kind + " · " + row.summary,
    ...artwork(row.id),
    lockedThumb: art(row.id + "-locked", "pixels") ?? art(row.id + "-locked"),
    directions: row.directions,
    game,
    clue: row.kind,
    hours: row.opening_hours,
    summary: row.summary,
    location: row.kind,
    reason: row.reason,
    tip: row.tip,
    price: row.representative_price,
    mapUrl: row.map_url,
    visitOnHold: row.id === "euljiro-35",
    ...(row.id === "market" ? { guide: "cash" } : {}),
  };
}

// 장소 원본 스냅샷으로 즉시 표시하고, 연결에 성공하면 DB 결과 전체로 교체합니다.
export let places: Place[] = snapshot.map(toPlace);
export let catalogSource: "snapshot" | "supabase" = "snapshot";
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function usePlaces() {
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
    edges { node { id area_id sort_order name kind opening_hours directions representative_price summary reason tip lock_hint unlock_game_code map_url } }
    pageInfo { hasNextPage endCursor }
  }
}`;

export async function fetchPlaceRows(): Promise<PlaceRow[]> {
  const rows: PlaceRow[] = [];
  let cursor: string | null = null;
  do {
    const page: Page = await graphql<Page>(query, { variables: { cursor } });
    const collection = page.placesCollection;
    rows.push(...collection.edges.map(({ node }) => node));
    if (!collection.pageInfo.hasNextPage) break;
    if (!collection.pageInfo.endCursor || cursor === collection.pageInfo.endCursor)
      throw new Error("Invalid cursor");
    cursor = collection.pageInfo.endCursor;
  } while (cursor);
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
          !games.some((g) => g.code === r.unlock_game_code && areas[g.chapter - 1] === r.area_id)),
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
  if (!loading)
    loading = fetchPlaceRows()
      .then((rows) => {
        places = rows.map(toPlace);
        catalogSource = "supabase";
        listeners.forEach((notify) => notify());
      })
      .catch(() => {
        // 오프라인/권한 오류 시 검증된 장소 스냅샷을 사용하고 재시도할 수 있습니다.
        loading = undefined;
      });
  return loading;
}
