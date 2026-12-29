import { placePlaceholder, type Place } from "../data/catalog";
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
