import star from "./icons/star.svg?inline";
import pin from "./icons/pin.svg?inline";
import clock from "./icons/clock.svg?inline";
import bulb from "./icons/bulb.svg?inline";
import type { Place } from "../data/catalog";

export function PlaceFacts({ place, compact = false }: { place: Place; compact?: boolean }) {
  const facts = [
    [star, "왜 좋은지", place.reason ?? place.hint],
    [pin, "가는 법", place.directions],
    [clock, "영업시간", place.hours],
    [star, "대표 가격", compact ? undefined : place.price],
    [bulb, "여기서 쓰는 팁", place.tip],
  ] as const;
  return (
    <div className="tv-facts">
      {facts.map(([icon, label, value]) =>
        value ? (
          <div key={label}>
            <img src={icon} alt="" />
            <div>
              <h2>{label}</h2>
              <p>{value}</p>
            </div>
          </div>
        ) : null,
      )}
    </div>
  );
}
