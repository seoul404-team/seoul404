import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link, useLocation } from "react-router";
import { href, isFocusedMap, isStreetMap, paths } from "../../../shared/navigation/paths";
import { type Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";

export function MapActions({ place, summary }: { place: Place; summary?: boolean }) {
  const { tr } = useDiscoveryCopy();
  const { saved, toggle, locked, back } = useTravel();
  const { state } = useLocation();
  const origin = typeof state?.fromMap === "string" && (isFocusedMap(state.fromMap) || state.fromMap === paths.discover) ? state.fromMap : undefined;
  const resumeKey = !summary && origin && typeof state?.fromMapKey === "string" ? state.fromMapKey : undefined;
  const target = resumeKey && origin ? origin : origin && isStreetMap(origin)
    ? href.streetPlace(place.id)
    : href.placeMap(place.id);
  const returning = summary && state?.fromMap === target;
  if (locked(place))
    return (
      <Link className="v-btn" to={href.place(place.id)}>
        {tr("잠금 해제 방법 보기")}
      </Link>
    );
  return (
    <div className="tv-actions">
      {summary && (
        <button className="v-btn soft" onClick={() => toggle(place.id)} aria-pressed={saved(place.id)}>
          {tr(saved(place.id) ? "저장 취소" : "저장하기")}
        </button>
      )}
      <Link
        className={"v-btn " + (summary ? "soft" : "light")}
        to={target}
        state={{ filter: state?.filter, group: state?.group, mapArea: state?.mapArea, ...(resumeKey && { mapResumeKey: resumeKey }) }}
        replace={!!resumeKey || (!!state?.fromMap && summary)}
        onClick={(event) => {
          if (!returning || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          back();
        }}
      >
        {tr("지도에서 보기")}
      </Link>
      {place.visitOnHold ? (
        <button className="v-btn" disabled>{tr("영업 확인 전 방문 보류")}</button>
      ) : (
        <a className="v-btn" href={place.mapUrl} target="_blank" rel="noopener noreferrer">
          {tr("길찾기")}
        </a>
      )}
    </div>
  );
}
