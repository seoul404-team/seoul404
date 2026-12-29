import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { placePlaceholder, type Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { asset } from "../model/place";
import bookmarkIcon from "./icons/mark.svg?inline";
import { PlaceImage } from "./PlaceImage";
import { PlacePhoto } from "./PlacePhoto";
import { PlacePopo } from "./PlacePopo";

const districtArt: Record<string, string> = {
  namsan: asset("namsan"),
  mangwon: asset("market"),
  gangnam: "/v8/districts/gangnam.png",
  seongsu: "/v8/districts/seongsu.png",
  euljiro: "/v8/districts/euljiro.webp",
};

export function Cover({ place, area }: { place?: Place; area: string }) {
  const { tr, back: backText } = useDiscoveryCopy();
  const { back, saved, toggle } = useTravel();
  return (
    <div className="tv-cover">
      {place ? (
        <PlacePhoto placeId={place.id} width={430} height={400} alt="" />
      ) : (
        <PlaceImage
          src={districtArt[area] ?? placePlaceholder}
          alt=""
          width={430}
          height={310}
          fetchPriority="high"
          data-image-kind="illustration"
          data-district-cover={area}
        />
      )}
      {place && <PlacePopo key={place.id} id={place.id} />}
      <button aria-label={backText} onClick={back}>
        <LineIcon name="chevron-left" />
      </button>
      {place ? (
        <button
          aria-label={tr(saved(place.id) ? "저장 취소" : "저장하기")}
          aria-pressed={saved(place.id)}
          onClick={() => toggle(place.id)}
        >
          <img src={bookmarkIcon} alt="" />
        </button>
      ) : (
        <Link to={paths.saved} aria-label={tr("저장한 곳")}>
          <img src={bookmarkIcon} alt="" />
        </Link>
      )}
    </div>
  );
}
