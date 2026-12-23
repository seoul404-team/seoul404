import { chapters, games, type Game, type GameCode } from "../../games";
import { areas, places, type Place } from "../data/catalog";

export const title = (id: string) => chapters[areas.indexOf(id)];

export const byId = (id: string) => places.find((p) => p.id === id);

export const kind = (place: Place) => (place.game ? "숨은 명소" : "유명한 곳");

export const asset = (id: string) => "/v8/travel/" + id + ".webp";

// 기존 게임 보상 카드와 1:1 연결. 새로 배정된 숨은 명소는 같은 게임을 깨면 함께 열린다.
const rewardIds: Record<Exclude<GameCode, `bonus-${string}`>, string> = {
  "1-1": "jamdubong",
  "1-2": "dasan",
  "1-3": "jinsoa",
  "1-4": "stair",
  "2-1": "hotteok",
  "2-2": "riverside",
  "2-3": "night",
  "3-1": "coex",
  "3-2": "starfield",
  "4-1": "forest",
  "4-2": "yeonmu",
  "4-3": "popup",
  "5-1": "euljiro-34",
  "5-2": "euljiro-03",
  "5-3": "euljiro-02",
};

// 유명한 곳은 초기 개방, 숨은 명소는 명시된 게임 성공 후 개방한다.
// 카드 보상과 장소 자체의 개방 조건은 별개다.
export const requiredStars = (place: Place) => place.minStars ?? 1;

export function gameSecrets(code: GameCode) {
  return places.filter(p => p.game === code).sort((a, b) => requiredStars(a) - requiredStars(b));
}

export function isPlaceOpen(place: Place, cleared: (code: GameCode, minimum?: number) => boolean): boolean {
  return !place.game || cleared(place.game, requiredStars(place));
}

export function countOpenPlaces(list: readonly Place[], cleared: (code: GameCode, minimum?: number) => boolean): number {
  return new Set(list.filter((place) => isPlaceOpen(place, cleared)).map((place) => place.id)).size;
}

export function findPlace({ code }: Game) {
  if (code === "bonus-1" || code === "bonus-2") return undefined;
  return byId(rewardIds[code]);
}

export function filterPlaces(list: Place[], filter: string, saved: (id: string) => boolean) {
  return list.filter((place) => {
    if (filter === "저장한 곳") return saved(place.id);
    if (filter === "숨은 명소") return !!place.game;
    return filter === "전체" || place.tags.includes(filter);
  });
}

export function unlock(place: Place) {
  const game = games.find((g) => g.code === place.game);
  if (!game) return "";
  if (game.code === "1-1") return game.code + " " + game.name + "에서 별 " + requiredStars(place) + "개를 받으면 열려요";
  const name = game.name;
  const last = name.charCodeAt(name.length - 1);
  const particle = last >= 44032 && (last - 44032) % 28 ? "을" : "를";
  return game.code + " " + name + particle + " 깨면 열려요";
}
