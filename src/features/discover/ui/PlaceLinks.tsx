import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import type { Spot } from "../api/catalog";
export function PlaceLinks({ places }: { places: Spot[] }) {
  return (
    <>
      {places.map((p) => (
        <Link key={p.id} to={href.place(p.id)}>
          {p.title}
        </Link>
      ))}
    </>
  );
}
