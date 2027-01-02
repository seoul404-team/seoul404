import { usePlaces } from "../../places";
import { placeOf, title, type Card } from "../model/cards";
import { Art } from "./Art";

export function CardArt({ card, locked = false }: { card: Card; locked?: boolean }) {
  usePlaces();
  const { game, place } = card;
  if (!place) {
    return (
      <span className="rm-art" data-locked={locked}>
        <img className="rm-goods" src={`/v8/items/${game.code}${locked ? "-locked" : ""}.webp`} alt="" />
      </span>
    );
  }
  return <Art name={title(card)} place={placeOf(card)} locked={locked} />;
}
