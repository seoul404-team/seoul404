import { chapters, games, type Game } from "../../games";
import { areas, places, type Place } from "../data/catalog";

export const title = (id: string) => chapters[areas.indexOf(id)];

export const byId = (id: string) => places.find((p) => p.id === id);

export const kind = (place: Place) => (place.game ? "숨은 명소" : "유명한 곳");

export const asset = (id: string) => "/v8/travel/" + id + ".png";

export const findPlace = (game: Game) =>
  places.find((p) => p.name === game.place) ?? places.find((p) => p.game === game.code);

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
  const name = game.name;
  const last = name.charCodeAt(name.length - 1);
  const particle = last >= 44032 && (last - 44032) % 28 ? "을" : "를";
  return game.code + " " + name + particle + " 깨면 열려요";
}
