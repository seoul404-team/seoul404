import { title, type Card } from "../model/cards";
import { Art } from "./Art";

// 도감에 지정된 망원동 컷은 같은 장소의 목록 썸네일과 구도가 다르다.
export function CardArt({ card, locked = false, small = false }: { card: Card; locked?: boolean; small?: boolean }) {
  const { game, place } = card;
  if (locked && (game.code === "2-2" || game.code === "2-3")) {
    const icon = game.code === "2-2" ? (place ? "bench" : "ramen") : (place ? "view" : "drone");
    return (
      <span className="rm-art" data-locked="true">
        <img className="rm-shadow" src={`/v8/confirmed/achievement-${icon}-locked.webp`} alt="" />
      </span>
    );
  }
  if (!locked && game.code === "2-1") {
    return (
      <span className="rm-art">
        {place
          ? <img className="rm-street" src="/v8/travel/street.webp" alt="" />
          : <img className="rm-cushion" src="/v8/confirmed/achievement-hotteok.webp" alt="" />}
      </span>
    );
  }
  return <Art name={title(card)} place={place ? game : undefined} locked={locked} size={small ? "sm" : "normal"} />;
}
