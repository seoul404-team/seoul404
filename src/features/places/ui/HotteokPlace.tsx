import { LineIcon } from "../../../shared/ui/LineIcon";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { GalleryImages } from "../ui/GalleryImages";
import { useLocation } from "react-router";
import { useCard } from "../../collection";
import { gameByCode } from "../../games";
import type { Place } from "../data/catalog";
import { Cover } from "./Cover";
import { PlaceFacts } from "./PlaceFacts";
import { MapActions } from "./MapActions";
import "./HotteokPlace.scss";

function ReceivedItem({ place }: { place: Place }) {
  const { tr } = useDiscoveryCopy();
  const game = gameByCode(place.game ?? "2-1");
  const { open, modal } = useCard();
  if (!game) return null;
  return (
    <>
      <button
        className="hotteok-item"
        type="button"
        aria-haspopup="dialog"
        onClick={() => open({ game, place: false })}
      >
        <span>
          <img src="/v8/travel/hotteok-cushion.svg" alt="" />
        </span>
        {tr("같이 받은 물건 카드")}: {tr(game.item)} <LineIcon name="chevron-right" size={16} />
      </button>
      {modal}
    </>
  );
}

// 3-3 열린 숨은 명소 · 3455:49363
export function HotteokPlace({ place }: { place: Place }) {
  const { tr, lang } = useDiscoveryCopy();
  const { key } = useLocation();
  return (
    <article lang={lang} className="tv-detail hotteok-place">
      <Cover area={place.area} place={place} />
      <div className="tv-surface">
        <div className="tv-title">
          <h1>{tr(place.name)}</h1>
          <span className="hotteok-open">
            <img src="/v8/travel/hotteok-unlocked.svg" alt={tr("열림")} />
          </span>
        </div>
        <p>{tr(place.location ?? "")}</p>
        <p>{tr(place.summary ?? "")}</p>
        <GalleryImages place={place} />
        <PlaceFacts place={place} />
        <ReceivedItem key={key} place={place} />
        <MapActions place={place} />
      </div>
    </article>
  );
}
