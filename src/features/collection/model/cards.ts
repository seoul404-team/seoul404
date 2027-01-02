import { chapters, gameByCode, games, type Game } from "../../games";
import { byId, findPlace, places, requiredStars } from "../../places";

// spot은 게임 보상으로 받지 않는 숨은 명소의 장소 ID다.
export type Card = { game: Game; place: boolean; spot?: string };

export const region = (g: Game) => chapters[g.chapter - 1];

export const placeOf = ({ game, spot }: Card) => (spot ? byId(spot) : findPlace(game));

export const title = (card: Card) =>
  card.spot ? placeOf(card)?.name ?? "" : card.place ? card.game.place : card.game.item;

export const kind = ({ place }: Card) => (place ? "장소" : "물건");

const rewards: Card[] = games.flatMap((game) =>
  game.place
    ? [
        { game, place: true },
        { game, place: false },
      ]
    : [{ game, place: false }],
);

const rewardPlaces = new Set(games.map((game) => findPlace(game)?.id));
const spots: Card[] = places.flatMap(({ id, game: code }) => {
  const game = gameByCode(code);
  return game && !rewardPlaces.has(id) ? [{ game, place: true, spot: id }] : [];
});

export const cards = [...rewards, ...spots];

export const cardCount = cards.length;

type Cleared = (code: string, minimum?: number) => boolean;

// 숨은 명소 카드는 지도에서 그 장소가 열리는 별 수를 그대로 따른다.
export const isEarned = (card: Card, cleared: Cleared) => {
  const place = card.spot && placeOf(card);
  return cleared(card.game.code, place ? requiredStars(place) : 1);
};

export const collected = (cleared: Cleared) => cards.filter((card) => isEarned(card, cleared)).length;
