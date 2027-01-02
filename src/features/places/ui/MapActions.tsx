import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { mapIcon, useSaving } from "../../discover";
import { type Place } from "../data/catalog";
import { useMapReturn } from "../hooks/useMapReturn";
import { useTravel } from "../hooks/useTravel";
import { SaveIcon } from "./SaveIcon";
import styles from "./MapActions.module.scss";

export function MapActions({ place }: { place: Place }) {
  const { tr } = useDiscoveryCopy();
  const { locked, saved, groupFor } = useTravel();
  const { save, view } = useSaving();
  const group = saved(place.id) ? groupFor(place.id) : undefined;
  const { course, mapState, replace, showOnMap } = useMapReturn(place);
  if (locked(place))
    return (
      <Link className="v-btn" to={href.place(place.id)}>
        {tr("잠금 해제 방법 보기")}
      </Link>
    );
  return <>
    <div className={styles.actions}>
      {/* 글자를 바꾸면 옆 버튼이 밀리므로 저장 상태는 그림과 바탕색으로만 알린다. */}
      <button type="button" className={styles.save} aria-label={tr(group ? "저장 그룹 변경" : "저장하기")}
        aria-pressed={!!group} aria-haspopup="dialog" onClick={() => save(place.id)}>
        <SaveIcon saved={!!group} art={group && mapIcon(group.shape)} />{tr("저장")}
      </button>
      {course ? (
        <button type="button" onClick={showOnMap}>{tr("지도에서 보기")}</button>
      ) : (
        <Link to={paths.discover} state={mapState} replace={replace}>{tr("지도에서 보기")}</Link>
      )}
      {place.visitOnHold ? (
        <button disabled>{tr("방문 보류")}</button>
      ) : (
        <a href={place.mapUrl} target="_blank" rel="noopener noreferrer">
          {tr("길찾기")}
        </a>
      )}
    </div>
    {view}
  </>;
}
