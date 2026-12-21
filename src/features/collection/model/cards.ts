import { chapters, games, type Game } from "../../games";

export type Card = { game: Game; place: boolean };

export const region = (g: Game) => chapters[g.chapter - 1] ?? "보너스";

export const title = ({ game, place }: Card) => (place ? game.place : game.item);

export const kind = ({ place }: Card) => (place ? "장소" : "물건");

export const cards = games.flatMap((game) =>
  game.place
    ? [
        { game, place: true },
        { game, place: false },
      ]
    : [{ game, place: false }],
);

export const cardCount = cards.length;

export const collected = (cleared: (code: string) => boolean) =>
  cards.filter(({ game }) => cleared(game.code)).length;
