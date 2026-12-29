import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import type { Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { LineIcon } from "../../../shared/ui/LineIcon";
import bookmarkIcon from "./icons/mark.svg?inline";
import { PlacePhoto } from "./PlacePhoto";
import { PlacePopo } from "./PlacePopo";

export function Cover({ place }: { place: Place }) {
  const { tr, back: backText } = useDiscoveryCopy();
  const { back, saved, toggle } = useTravel();
  return (
    <div className="tv-cover">
      <PlacePhoto placeId={place.id} width={430} height={400} alt="" />
      <PlacePopo key={place.id} id={place.id} />
      <button aria-label={backText} onClick={back}>
        <LineIcon name="chevron-left" />
      </button>
      <button
        aria-label={tr(saved(place.id) ? "저장 취소" : "저장하기")}
        aria-pressed={saved(place.id)}
        onClick={() => toggle(place.id)}
      >
        <img src={bookmarkIcon} alt="" />
      </button>
    </div>
  );
}
