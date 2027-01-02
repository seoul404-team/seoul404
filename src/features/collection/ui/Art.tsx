import { asset } from "../../../shared/assets/room";
import type { Place } from "../../places";
import { icons, tints } from "../data/art";

export function Art({
  name,
  place,
  locked = false,
}: {
  name: string;
  place?: Place;
  locked?: boolean;
}) {
  if (locked && place?.lockedThumb) {
    return (
      <span className="rm-art" data-locked="true">
        <img className="rm-shadow" src={place.lockedThumb} alt="" />
      </span>
    );
  }
  const src = place ? place.thumb : asset(icons[name] ?? "book.webp");
  return (
    <span className="rm-art" data-locked={locked}>
      {tints[name] ? (
        <span style={{ backgroundColor: tints[name] }} />
      ) : (
        <img src={src} alt="" className={place ? "rm-photo" : undefined} />
      )}
    </span>
  );
}
