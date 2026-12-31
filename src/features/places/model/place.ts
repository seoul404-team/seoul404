import { chapters, gameByCode, gameTitle, type Game, type GameCode } from "../../games";
import { areas, byId, places, type Place } from "../data/catalog";

export const title = (id: string) => chapters[areas.indexOf(id)];

export { byId };

export const kind = (place: Place) => (place.game ? "숨은 명소" : "유명한 곳");

// 발견 지도에서 이 장소의 카드를 열고, 닫으면 해당 동네가 보이게 하는 화면 상태.
export const mapFocus = (place: Place) => ({ mapArea: place.area, area: place.area, focus: place.id });

export const asset = (id: string) => "/v8/travel/" + id + ".webp";

// 게임 보상 카드와 1:1 연결. 카드는 그 게임을 깨면 열리는 숨은 명소다.
// 막차 잡기(3-3)는 장소 카드가 없고, 야장 먹방(5-3)은 여는 숨은 명소가 없어 유명한 곳을 준다.
const rewardIds: Record<Exclude<GameCode, "3-3">, string> = {
  "1-1": "jamdubong",
  "1-2": "dasan",
  "1-3": "jinsoa",
  "2-1": "mangwon-24",
  "2-2": "riverside",
  "2-3": "night",
  "3-1": "gangnam-24",
  "3-2": "gangnam-25",
  "4-1": "seongsu-26",
  "4-2": "seongsu-31",
  "4-3": "popup",
  "5-1": "cliff",
  "5-2": "euljiro-34",
  "5-3": "euljiro-03",
  "5-4": "euljiro-28",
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
  if (code === "3-3") return undefined;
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
  const game = gameByCode(place.game);
  if (!game) return "";
  if (game.code === "1-1") return gameTitle(game) + "에서 별 " + requiredStars(place) + "개를 받으면 열려요";
  const name = game.name;
  const last = name.charCodeAt(name.length - 1);
  const particle = last >= 44032 && (last - 44032) % 28 ? "을" : "를";
  return gameTitle(game) + particle + " 깨면 열려요";
}
