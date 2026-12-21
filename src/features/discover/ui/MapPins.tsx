import type { CSSProperties } from "react";
import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { useTravel, type Place } from "../../places";
import { clusters, mapPoint, pinImage } from "../data/map";

type Props = {
  area: string;
  filter: string;
  list: Place[];
  active?: Place;
};

export function MapPins({ area, filter, list, active }: Props) {
  const { locked, discovered } = useTravel();
  const grouped = area === "namsan" && filter === "전체";
  const pins = grouped ? list.filter((p) => p.game || p === active) : list;

  return (
    <>
      {grouped &&
        clusters.map(({ name, count, x, y }) => (
          <Link key={name} className="pm-group" style={{ left: x, top: y }} to={href.district(area)}>
            {name}
            <span>{count}</span>
          </Link>
        ))}
      {pins.map((p) => {
        const [x, top] = mapPoint(p.id);
        const left = grouped && p.id === "tower" ? 205 : x;
        const selected = active === p;
        const hidden = locked(p);
        const found = discovered(p);
        const symbol = p.id === "riverside" ? "bench" : p.id === "night" ? "telescope" : undefined;
        const textOnly = area === "mangwon" || (grouped && !p.game);
        return (
          <Link
            key={p.id}
            to={href.place(p.id)}
            state={{ area, filter }}
            aria-label={hidden ? "숨은 명소 · " + p.hint : p.name}
            aria-current={selected ? "location" : undefined}
            data-discovered={found}
            className="pm-pin"
            style={{ left, top, "--pin-x": left + "px" } as CSSProperties}
          >
            {symbol ? (
              <span className="pm-symbol">
                <img src={pinImage(symbol, found)} alt="" draggable={false} />
              </span>
            ) : hidden ? (
              <span className="pm-hidden">?</span>
            ) : textOnly ? (
              <span className="pm-label">{p.name}</span>
            ) : (
              <>
                <img className="pm-thumb" src={p.thumb} alt="" draggable={false} />
                {selected && (
                  <span className="pm-caption" data-above={top > 566}>
                    {p.name}
                  </span>
                )}
              </>
            )}
          </Link>
        );
      })}
    </>
  );
}
