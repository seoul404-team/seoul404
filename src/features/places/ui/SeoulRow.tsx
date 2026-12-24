import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import type { Place } from "../data/catalog";
import { previewIntent } from "../data/photoIntent";
import { useTravel } from "../hooks/useTravel";
import { kind, title, unlock } from "../model/place";
import { Thumb, type DistrictOrigin } from "./PlaceRow";
import "./seoul.scss";

// V8 3455:48520, 48087, 47773. 동일한 장소를 추천 시트, 서울 목록, 망원동 상세에서 공유한다.
export function SeoulRow({
  place,
  filter,
  variant = "sheet",
  origin,
}: {
  place: Place;
  filter?: string;
  variant?: "sheet" | "list" | "district";
  origin?: DistrictOrigin;
}) {
  const { tr, unlockText } = useDiscoveryCopy();
  const { locked } = useTravel();
  const hidden = locked(place);
  const district = variant === "district";
  const area = tr(place.id === "gwangjang" ? "을지로·종로" : title(place.area));
  const subtitle = hidden
    ? (district ? tr(place.category) : area) + " · " + unlockText(unlock(place), place.game, place.minStars)
    : district
      ? tr(place.location?.split(" · ")[1] ?? place.hint)
      : area + " · " + tr(place.category);
  return (
    <Link
      className={`seoul-row seoul-row--${variant}`}
      to={href.place(place.id)}
      state={hidden && origin ? origin : { filter }}
      data-locked={hidden}
      {...previewIntent(place, hidden)}
    >
      <span className="seoul-row-art">
        <Thumb place={place} locked={hidden} />
      </span>
      <div>
        <strong>{tr(hidden ? place.hint : place.name)}</strong>
        <p>{subtitle}</p>
      </div>
      {district ? (
        <LineIcon name={hidden ? "lock" : "lock-open"} />
      ) : (
        <span className="seoul-row-kind" data-secret={!!place.game}>
          {tr(hidden ? "잠김" : kind(place))}
        </span>
      )}
    </Link>
  );
}
