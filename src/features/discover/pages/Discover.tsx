import { Navigate, useLocation, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { areas, byId, filters, mapFocus, usePlaces } from "../../places";
import { SeoulMap } from "../ui/SeoulMap";

export function Discover() {
  usePlaces();
  const { state } = useLocation();
  const filter = filters.includes(state?.filter) ? state.filter : "전체";
  return (
    <div className="dm-map">
      <SeoulMap filter={filter} />
    </div>
  );
}

// 이미 공유된 예전 지도 주소를 발견 지도의 같은 동네와 장소로 연결한다.
export function SharedMap() {
  const { state } = useLocation();
  const { districtId, placeId } = useParams();
  const place = placeId ? byId(placeId) : undefined;
  if (placeId ? !place : districtId && !areas.includes(districtId)) return <Missing />;
  const target = place ? mapFocus(place) : districtId ? { mapArea: districtId, area: districtId } : undefined;
  return <Navigate replace to={paths.discover} state={{ filter: state?.filter, ...target }} />;
}
