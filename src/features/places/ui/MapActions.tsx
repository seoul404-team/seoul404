import { Link, useLocation } from "react-router";
import { href, isStreetMap } from "../../../shared/navigation/paths";
import { type Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";

export function MapActions({ place, summary }: { place: Place; summary?: boolean }) {
  const { saved, toggle, locked, back } = useTravel();
  const { state } = useLocation();
  const target = typeof state?.fromMap === "string" && isStreetMap(state.fromMap)
    ? href.streetPlace(place.id)
    : href.placeMap(place.id);
  const returning = summary && state?.fromMap === target;
  if (locked(place))
    return (
      <Link className="v-btn" to={href.place(place.id)}>
        잠금 해제 방법 보기
      </Link>
    );
  return (
    <div className="tv-actions">
      {summary && (
        <button className="v-btn soft" onClick={() => toggle(place.id)} aria-pressed={saved(place.id)}>
          {saved(place.id) ? "저장 취소" : "저장하기"}
        </button>
      )}
      <Link
        className={"v-btn " + (summary ? "soft" : "light")}
        to={target}
        state={{ filter: state?.filter, group: state?.group }}
        replace={!!state?.fromMap && summary}
        onClick={(event) => {
          if (!returning || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          back();
        }}
      >
        지도에서 보기
      </Link>
      {place.visitOnHold ? (
        <button className="v-btn" disabled>영업 확인 전 방문 보류</button>
      ) : (
        <a className="v-btn" href={place.mapUrl} target="_blank" rel="noopener noreferrer">
          길찾기
        </a>
      )}
    </div>
  );
}
