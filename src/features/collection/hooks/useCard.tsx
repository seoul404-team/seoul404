import { useState } from "react";
import { useNavigate } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { findPlace, usePlaces } from "../../places";
import { useGameStore } from "../../progress";
import { type Card } from "../model/cards";
import { CardDialog } from "../ui/CardDialog";

export function useCard(initialItem?: Card) {
  usePlaces();
  const { cleared } = useGameStore();
  const nav = useNavigate();
  const [card, setCard] = useState(initialItem);
  const open = (target: Card) => {
    const dest = findPlace(target.game);
    if (target.place && cleared(target.game.code) && dest) nav(href.place(dest.id));
    else setCard(target);
  };
  return { open, modal: card && <CardDialog card={card} close={() => setCard(undefined)} /> };
}
