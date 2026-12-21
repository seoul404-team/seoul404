import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { areas, type Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { asset } from "../model/place";

export function Cover({ place, area }: { place?: Place; area: string }) {
  const { back, saved, toggle } = useTravel();
  const src = place
    ? place.banner
      ? asset(place.id + "-banner")
      : place.thumb
    : asset(["namsan", "market", "comfortable-banner", "park-banner", "street"][areas.indexOf(area)]);
  return (
    <div className="tv-cover">
      <img src={src} alt="" />
      <button aria-label="뒤로" onClick={back}>
        <img src="/v8/travel/back.svg" alt="" />
      </button>
      {place ? (
        <button
          aria-label={saved(place.id) ? "저장 취소" : "저장하기"}
          aria-pressed={saved(place.id)}
          onClick={() => toggle(place.id)}
        >
          <img src="/v8/travel/mark.svg" alt="" />
        </button>
      ) : (
        <Link to={paths.saved} aria-label="저장한 곳">
          <img src="/v8/travel/mark.svg" alt="" />
        </Link>
      )}
    </div>
  );
}
