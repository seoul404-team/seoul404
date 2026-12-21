import { Link, useLocation } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { type Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";

export function MapActions({ place, summary }: { place: Place; summary?: boolean }) {
  const { saved, toggle } = useTravel();
  const state = { area: place.area, placeId: place.id, filter: useLocation().state?.filter };
  return (
    <div className="tv-actions">
      {summary && (
        <button className="v-btn soft" onClick={() => toggle(place.id)} aria-pressed={saved(place.id)}>
          {saved(place.id) ? "저장 취소" : "저장하기"}
        </button>
      )}
      <Link className={"v-btn " + (summary ? "soft" : "light")} to={paths.discover} state={state}>
        지도에서 보기
      </Link>
      <Link className="v-btn" to={paths.discover} state={{ ...state, directions: true }}>
        길찾기
      </Link>
    </div>
  );
}
