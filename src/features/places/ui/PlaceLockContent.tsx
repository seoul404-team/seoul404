import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../../shared/navigation/useDiscoveryHistory";
import { useGameStore } from "../../progress";
import type { Place } from "../data/catalog";
import { title, unlock } from "../model/place";
import { Thumb } from "./Thumb";

export function PlaceLockContent({ place, headingId, locationShown }: {
  place: Place;
  headingId?: string;
  locationShown: boolean;
}) {
  const { canPlay } = useGameStore();
  const { next: discoveryOrigin } = useDiscoveryHistory();
  const { tr, unlockText } = useDiscoveryCopy();
  if (!place.game) return null;
  const available = canPlay(place.game);
  return <>
    <Thumb place={place} locked />
    <h1 id={headingId}>{tr(place.hint)}</h1>
    <p>{tr(place.clue ?? title(place.area) + " · " + place.category)}<br />{unlockText(unlock(place), place.game, place.minStars)}</p>
    {available ? (
      <Link className="v-btn" to={href.tutorial(place.game)} state={{ secretPin: place.id, discoveryOrigin }}>{tr("게임으로 열기")}</Link>
    ) : (
      <Link className="v-btn" to={paths.exploration} state={{ code: place.game, placeId: place.id, discoveryOrigin }}>
        {tr("잠금 해제 방법 보기")}
      </Link>
    )}
    <small>{tr(locationShown ? "이름과 장소 정보는 게임을 깨면 보여요" : "정확한 위치와 이름은 게임을 깨면 보여요")}</small>
  </>;
}
