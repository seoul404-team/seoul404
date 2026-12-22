import { Link, useLocation } from "react-router";
import { paths, href } from "../../../shared/navigation/paths";
import { type Place } from "../data/catalog";
import { hasMapPoint } from "../data/mapPoints";
import { districtPhotos, photoIntent } from "../data/photoIntent";
import { title } from "../model/place";
import { useTravel } from "../hooks/useTravel";

export function MapActions({ place, summary }: { place: Place; summary?: boolean }) {
  const { saved, toggle, locked, back } = useTravel();
  const { state } = useLocation();
  const fromSelectedCard = state?.fromMap && state.selected === place.id;
  const mapped = hasMapPoint(place.id) || fromSelectedCard;
  const target = { area: place.area, placeId: place.id, filter: state?.filter, group: state?.group };
  const returning = summary && fromSelectedCard;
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
        to={mapped ? paths.discover : href.district(place.area)}
        {...photoIntent(mapped ? undefined : districtPhotos[place.area])}
        state={mapped ? target : undefined}
        replace={!!state?.fromMap && summary}
        onClick={(event) => {
          if (!returning || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          back();
        }}
      >
        {mapped ? "지도에서 보기" : title(place.area) + " 둘러보기"}
      </Link>
      {place.visitOnHold ? (
        <button className="v-btn" disabled>영업 확인 전 방문 보류</button>
      ) : (
        <a className="v-btn" href={place.mapUrl} target="_blank" rel="noopener noreferrer">
          {mapped ? "길찾기" : "네이버 지도에서 보기"}
        </a>
      )}
    </div>
  );
}
