import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link, useLocation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { type Place } from "../data/catalog";
import { mapFocus } from "../model/place";
import { useTravel } from "../hooks/useTravel";

export function MapActions({ place }: { place: Place }) {
  const { tr } = useDiscoveryCopy();
  const { locked } = useTravel();
  const { state } = useLocation();
  // 지도에서 연 장소라면 보던 구도로, 아니라면 이 장소를 중심으로 발견 지도를 연다.
  const resumeKey = typeof state?.fromMapKey === "string" ? state.fromMapKey : undefined;
  const mapState = { ...mapFocus(place), filter: state?.filter, group: state?.group,
    ...(resumeKey && { mapArea: state?.mapArea, mapResumeKey: resumeKey }) };
  if (locked(place))
    return (
      <Link className="v-btn" to={href.place(place.id)}>
        {tr("잠금 해제 방법 보기")}
      </Link>
    );
  return (
    <div className="tv-actions">
      <Link
        className="v-btn light"
        to={paths.discover}
        state={mapState}
        replace={!!resumeKey}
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
