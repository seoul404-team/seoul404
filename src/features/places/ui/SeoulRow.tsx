import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import type { Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { kind, title, unlock } from "../model/place";
import { Thumb } from "./PlaceRow";
import "./seoul.scss";

function SeoulThumb({ place, locked, district }: { place: Place; locked: boolean; district: boolean }) {
  const id = place.id;
  if (locked && (id === "night" || id === "riverside")) {
    return <img src={`/v8/travel/${id}-${district ? "locked" : "tile"}.svg`} alt="" />;
  }
  if (locked) return <Thumb place={place} locked />;
  if (id === "forest") return <span className="seoul-forest-art" />;
  if (district && id === "hotteok") return <span className="seoul-hotteok-art" />;
  if (["market", "hotteok", "tower"].includes(id)) {
    return <img src={`/v8/discover/${id}.png`} alt="" />;
  }
  return <Thumb place={place} locked={false} />;
}

// V8 3455:48520, 48087, 47773. 동일한 장소를 추천 시트, 서울 목록, 망원동 상세에서 공유한다.
export function SeoulRow({
  place,
  filter,
  variant = "sheet",
}: {
  place: Place;
  filter?: string;
  variant?: "sheet" | "list" | "district";
}) {
  const { locked } = useTravel();
  const hidden = locked(place);
  const district = variant === "district";
  const area = place.id === "gwangjang" ? "을지로·종로" : title(place.area);
  const subtitle = hidden
    ? (district ? place.category : area) + " · " + unlock(place)
    : district
      ? (place.location?.split(" · ")[1] ?? place.hint)
      : area + " · " + place.category;
  return (
    <Link
      className={`seoul-row seoul-row--${variant}`}
      to={href.place(place.id)}
      state={{ filter }}
      data-locked={hidden}
    >
      <span className="seoul-row-art">
        <SeoulThumb place={place} locked={hidden} district={district} />
      </span>
      <div>
        <strong>{hidden ? place.hint : place.name}</strong>
        <p>{subtitle}</p>
      </div>
      {district ? (
        <LineIcon name={hidden ? "lock" : "lock-open"} />
      ) : (
        <span className="seoul-row-kind" data-secret={!!place.game}>
          {hidden ? "잠김" : kind(place)}
        </span>
      )}
    </Link>
  );
}
