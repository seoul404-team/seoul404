import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { placePlaceholder, type Place } from "../data/catalog";
import { useTravel } from "../hooks/useTravel";
import { asset } from "../model/place";
import backIcon from "./icons/back.svg?inline";
import bookmarkIcon from "./icons/mark.svg?inline";
import { PlaceImage } from "./PlaceImage";
import { PlacePhoto } from "./PlacePhoto";
import { PlacePopo } from "./PlacePopo";

// 동네 표지는 Storage 등록본과 동일한 정적 WebP 한 장으로 유지한다.
const districtCovers: Record<string, string> = {
  namsan: asset("namsan"),
  mangwon: asset("market"),
  gangnam: "/v8/places/gangnam-03.webp",
  seongsu: "/v8/places/seongsu-07.webp",
  euljiro: "/v8/places/euljiro-27.webp",
};

export function Cover({ place, area }: { place?: Place; area: string }) {
  const { back, saved, toggle } = useTravel();
  const src = districtCovers[area] ?? placePlaceholder;
  return (
    <div className="tv-cover">
      {place ? (
        <PlacePhoto placeId={place.id} alt="" />
      ) : (
        <PlaceImage
          src={src}
          alt=""
          width={430}
          height={310}
          fetchPriority="high"
          data-image-kind={src.startsWith("/v8/places/") ? "photo" : "illustration"}
        />
      )}
      {place && <PlacePopo key={place.id} id={place.id} />}
      <button aria-label="뒤로" onClick={back}>
        <img src={backIcon} alt="" />
      </button>
      {place ? (
        <button
          aria-label={saved(place.id) ? "저장 취소" : "저장하기"}
          aria-pressed={saved(place.id)}
          onClick={() => toggle(place.id)}
        >
          <img src={bookmarkIcon} alt="" />
        </button>
      ) : (
        <Link to={paths.saved} aria-label="저장한 곳">
          <img src={bookmarkIcon} alt="" />
        </Link>
      )}
    </div>
  );
}
