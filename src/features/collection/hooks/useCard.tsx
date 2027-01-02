import { useState } from "react";
import { useNavigate } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { usePlaces } from "../../places";
import { useGameStore } from "../../progress";
import { isEarned, placeOf, type Card } from "../model/cards";
import { CardDialog } from "../ui/CardDialog";

export function useCard(initialItem?: Card) {
  usePlaces();
  const { cleared } = useGameStore();
  const nav = useNavigate();
  const [card, setCard] = useState(initialItem);
  const open = (target: Card) => {
    const dest = placeOf(target);
    if (target.place && isEarned(target, cleared) && dest) nav(href.place(dest.id));
    else setCard(target);
  };
  return { open, modal: card && <CardDialog card={card} close={() => setCard(undefined)} /> };
}
