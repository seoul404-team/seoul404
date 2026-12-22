import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { areas, byId, filters, loadPhotoPaths, usePlaces } from "../../places";
import { LocationPrompt } from "../ui/LocationPrompt";
import { PlaceMap } from "../ui/PlaceMap";
import { SeoulMap } from "../ui/SeoulMap";

export function Discover() {
  usePlaces();
  useEffect(() => { void loadPhotoPaths(); }, []);
  const { state } = useLocation();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const area = byId(state?.placeId)?.area ?? state?.area;
  const filter = filters.includes(state?.filter) ? state.filter : "전체";
  const onLocate = () => setAsking(true);

  // 2-1 서울 전체와 2-12 동네 지도를 구분한다. 위치 허용은 서울 지도로 복귀한다.
  return (
    <div className="dm-map">
      {areas.includes(area) ? (
        <PlaceMap
          key={area}
          area={area}
          groupId={state?.group}
          placeId={state?.placeId}
          filter={filter}
          directions={!!state?.directions}
          onLocate={onLocate}
        />
      ) : (
        <SeoulMap filter={filter} onLocate={onLocate} />
      )}
      {asking && (
        <LocationPrompt
          close={() => setAsking(false)}
          locate={() => {
            setAsking(false);
            navigate(paths.discover, { replace: true, state: { centered: true, filter } });
          }}
        />
      )}
    </div>
  );
}
