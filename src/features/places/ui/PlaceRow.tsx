import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import type { Place } from "../data/catalog";
import { asset, kind, unlock } from "../model/place";

export function Thumb({ place, locked }: { place: Place; locked: boolean }) {
  const silhouette = locked && place.area === "namsan";
  return (
    <img
      className={"tv-thumb" + (locked ? " locked" : "") + (silhouette ? " silhouette" : "")}
      alt=""
      src={silhouette ? asset(place.id + "-locked") : place.thumb}
    />
  );
}

export function Row({
  place,
  locked,
  simple,
  course,
  filter,
}: {
  place: Place;
  locked: boolean;
  simple?: boolean;
  course?: boolean;
  filter?: string;
}) {
  const category = simple && place.clue ? place.clue.split(" · ")[1] : place.category;
  return (
    <Link className={"tv-row" + (locked ? " muted" : "")} to={href.place(place.id)} state={{ filter }}>
      <Thumb place={place} locked={locked} />
      <div>
        <strong>{locked ? place.hint : place.name}</strong>
        <p>{locked ? category + " · " + unlock(place) : place.info}</p>
      </div>
      {course ? (
        <span className="tv-next" />
      ) : (
        <span className="tv-badge">{locked ? "잠김" : kind(place)}</span>
      )}
    </Link>
  );
}
