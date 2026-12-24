import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { placePlaceholder, type Place } from "../data/catalog";
import { previewIntent } from "../data/photoIntent";
import { kind, unlock } from "../model/place";
import { PlaceImage } from "./PlaceImage";
import { PlaceVisual } from "./PlacePhoto";

export function Thumb({ place, locked }: { place: Place; locked: boolean }) {
  const silhouette = locked && !!place.lockedThumb;
  const className = "tv-thumb" + (locked ? " locked" : "") + (silhouette ? " silhouette" : "");
  return locked ? (
    <PlaceImage className={className} alt="" src={place.lockedThumb ?? placePlaceholder} />
  ) : (
    <PlaceVisual className={className} alt="" place={place} />
  );
}

export type DistrictOrigin = { districtKey: string; fromPin: boolean };

export function Row({
  badge,
  place,
  locked,
  origin,
  course,
  filter,
  group,
}: {
  place: Place;
  locked: boolean;
  badge?: string;
  origin?: DistrictOrigin;
  course?: boolean;
  filter?: string;
  group?: string;
}) {
  const { tr, unlockText } = useDiscoveryCopy();
  const category = origin && place.clue ? place.clue.split(" · ")[1] : place.category;
  return (
    <Link className={"tv-row" + (locked ? " muted" : "")} to={href.place(place.id)}
      state={locked && origin ? origin : { filter, group }} {...previewIntent(place, locked)}>
      <Thumb place={place} locked={locked} />
      <div>
        <strong>{tr(locked ? place.hint : place.name)}</strong>
        <p>{locked ? tr(category) + " · " + unlockText(unlock(place), place.game, place.minStars) : tr(place.info)}</p>
      </div>
      {course ? (
        <span className="tv-next" />
      ) : (
        <span className="tv-badge">{badge ?? tr(locked ? "잠김" : kind(place))}</span>
      )}
    </Link>
  );
}
