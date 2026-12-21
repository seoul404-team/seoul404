import { useLocation } from "react-router";
import { useCard } from "../../collection";
import { games } from "../../games";
import type { Place } from "../data/catalog";
import { Cover } from "./Cover";
import { MapActions } from "./MapActions";
import "./HotteokPlace.scss";

function ReceivedItem({ place }: { place: Place }) {
  const game = games.find((g) => g.code === place.game);
  const { open, modal } = useCard();
  if (!game) return null;
  return (
    <>
      <button
        className="hotteok-item"
        type="button"
        aria-haspopup="dialog"
        onClick={() => open({ game, place: false })}
      >
        <span>
          <img src="/v8/travel/hotteok-cushion.svg" alt="" />
        </span>
        같이 받은 물건 카드: {game.item} <span aria-hidden="true">›</span>
      </button>
      {modal}
    </>
  );
}

// 3-3 열린 숨은 명소 · 3455:49363
export function HotteokPlace({ place }: { place: Place }) {
  const { key } = useLocation();
  const facts = [
    ["star", "왜 좋은지", place.reason],
    ["pin", "가는 법", place.directions],
    ["bulb", "여기서 쓰는 팁", place.tip],
  ];
  return (
    <article className="tv-detail hotteok-place">
      <Cover area={place.area} place={place} />
      <div className="tv-surface">
        <div className="tv-title">
          <h1>{place.name}</h1>
          <span className="hotteok-open">
            <img src="/v8/travel/hotteok-unlocked.svg" alt="열림" />
          </span>
        </div>
        <p>{place.location}</p>
        <div className="tv-facts">
          {facts.map(([icon, label, value]) => (
            <div key={icon}>
              <img src={`/v8/travel/${icon}.svg`} alt="" />
              <div>
                <h2>{label}</h2>
                <p>{value}</p>
              </div>
            </div>
          ))}
        </div>
        <ReceivedItem key={key} place={place} />
        <MapActions place={place} />
      </div>
    </article>
  );
}
