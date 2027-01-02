import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import type { Place } from "../data/catalog";
import { mapFocus } from "../model/place";

// 상세에서 발견 지도의 작은 팝업으로 돌아간다.
// 지도에서 연 장소라면 보던 구도로, 아니라면 이 장소를 중심으로 연다.
export function useMapReturn(place: Place) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const resumeKey = typeof state?.fromMapKey === "string" ? state.fromMapKey : undefined;
  const mapState = { ...mapFocus(place), filter: state?.filter, group: state?.group, savedAreas: state?.savedAreas,
    ...(resumeKey && { mapArea: state?.mapArea, mapResumeKey: resumeKey }) };
  const course = !!(resumeKey && state?.course);
  const replace = !!resumeKey;
  return { course, mapState, replace, showOnMap: () => course ? navigate(-1) : navigate(paths.discover, { state: mapState, replace }) };
}
