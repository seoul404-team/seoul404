import type { Card } from "../api/cards";
const normalize = (value: string) =>
  value.normalize("NFC").toLowerCase().trim();
export function filterCards(cards: Card[], input: string) {
  const term = normalize(input);
  return term
    ? cards.filter((card) => normalize(card.title).includes(term))
    : cards;
}
