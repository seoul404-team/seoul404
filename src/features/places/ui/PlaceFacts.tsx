import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { proseLang, usePlaceProse } from "../hooks/usePlaceProse";
import star from "./icons/star.svg?inline";
import pin from "./icons/pin.svg?inline";
import clock from "./icons/clock.svg?inline";
import bulb from "./icons/bulb.svg?inline";
import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useGameStore } from "../../progress";
import { guides } from "../../discover/data/guides";
import { guideCopy } from "../../discover/data/guideCopy";
import type { Place } from "../data/catalog";

export function PlaceFacts({ place, compact = false }: { place: Place; compact?: boolean }) {
  const { tr, hoursText } = useDiscoveryCopy();
  const { reason, directions, price, tip } = usePlaceProse(place);
  const { state } = useGameStore();
  const guide = place.guide && guides.find(g => g.id === place.guide);
  const facts = [
    [star, "왜 좋은지", reason ?? tr(place.hint)],
    [pin, "가는 법", directions],
    [clock, "영업시간", place.hours && hoursText(place.hours)],
    [star, "대표 가격", compact ? undefined : price],
    [bulb, "여기서 쓰는 팁", tip],
  ] as const;
  return (
    <div className="tv-facts">
      {facts.map(([icon, label, value]) =>
        value ? (
          <div key={label}>
            <img src={icon} alt="" />
            <div>
              <h2>{tr(label)}</h2>
              <p lang={proseLang(value)}>{value}</p>
            </div>
          </div>
        ) : null,
      )}
      {guide && <Link className="tv-facts-guide" to={href.guide(guide.id)}>
        {guideCopy(state.language).tr(guide.title)} <LineIcon name="chevron-right" size={14} />
      </Link>}
    </div>
  );
}
