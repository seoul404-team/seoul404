import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { mapIcon, useSaving } from "../../discover";
import { type Place } from "../data/catalog";
import { mapFocus } from "../model/place";
import { useTravel } from "../hooks/useTravel";
import { SaveIcon } from "./SaveIcon";
import styles from "./MapActions.module.scss";

export function MapActions({ place }: { place: Place }) {
  const { tr } = useDiscoveryCopy();
  const { locked, saved, groupFor } = useTravel();
  const { save, view } = useSaving();
  const group = saved(place.id) ? groupFor(place.id) : undefined;
  const { state } = useLocation();
  const navigate = useNavigate();
  // 지도에서 연 장소라면 보던 구도로, 아니라면 이 장소를 중심으로 발견 지도를 연다.
  const resumeKey = typeof state?.fromMapKey === "string" ? state.fromMapKey : undefined;
  const mapState = { ...mapFocus(place), filter: state?.filter, group: state?.group, savedAreas: state?.savedAreas,
    ...(resumeKey && { mapArea: state?.mapArea, mapResumeKey: resumeKey }) };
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
      {resumeKey && state?.course ? (
        <button type="button" onClick={() => navigate(-1)}>{tr("지도에서 보기")}</button>
      ) : (
        <Link to={paths.discover} state={mapState} replace={!!resumeKey}>{tr("지도에서 보기")}</Link>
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
