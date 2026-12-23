import { useLocation, useNavigate, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Missing } from "../../../shared/ui/Missing";
import { areas, byId, filters, usePlaces } from "../../places";
import { PlaceMap } from "../ui/PlaceMap";
import { SeoulMap } from "../ui/SeoulMap";

export function Discover() {
  usePlaces();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { districtId, placeId } = useParams();
  const area = placeId ? byId(placeId)?.area : districtId;
  if ((placeId || districtId) && (!area || !areas.includes(area))) return <Missing />;
  const filter = filters.includes(state?.filter) ? state.filter : "전체";
  const onLocate = () => navigate(paths.streetMap, { state: { locate: true } });

  return (
    <div className="dm-map">
      {area ? (
        <PlaceMap
          key={area}
          area={area}
          groupId={state?.group}
          placeId={placeId}
          filter={filter}
          directions={!!state?.directions}
          onLocate={onLocate}
        />
      ) : (
        <SeoulMap filter={filter} onLocate={onLocate} />
      )}
    </div>
  );
}
