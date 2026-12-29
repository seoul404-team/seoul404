import { LineIcon } from "../../../shared/ui/LineIcon";
import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import type { GameCode } from "../../games";
import { useGameStore } from "../../progress";
import { recommendationsFor } from "../data/recommendations";
import { useTravel } from "../hooks/useTravel";
import { byId, unlock } from "../model/place";

export function NearbyChoices({ code }: { code: GameCode }) {
  const { cleared } = useGameStore();
  const { locked } = useTravel();
  const choices = recommendationsFor(code, cleared);
  if (!choices.length) return null;
  return (
    <nav className="tv-nearby" aria-label="근처 여행지">
      <strong>근처 여행지</strong>
      {choices.map((choice, index) => {
        const letter = index ? "B" : "A";
        if ("mapUrl" in choice)
          return (
            <a key={letter} href={choice.mapUrl} target="_blank" rel="noopener noreferrer">
              <b>{letter}</b>{choice.name}<small>지도<LineIcon name="external" size={16} /></small>
            </a>
          );
        const place = byId(choice.id);
        if (!place) return null;
        if (place.visitOnHold)
          return <span key={letter}><b>{letter}</b>{choice.name}<small>방문 보류</small></span>;
        return (
          <Link key={letter} to={href.place(place.id)}>
            <b>{letter}</b>
            {locked(place) ? unlock(place) : choice.name}
          </Link>
        );
      })}
    </nav>
  );
}
