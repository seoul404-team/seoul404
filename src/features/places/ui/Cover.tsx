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
  const photoId = place?.id ?? (src.startsWith("/v8/places/") ? src.split("/").at(-1)?.replace(/\.webp$/, "") : undefined);
  return (
    <div className="tv-cover">
      {photoId ? <PlacePhoto placeId={photoId} alt="" /> : <PlaceImage src={src} alt="" data-image-kind="illustration" />}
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
