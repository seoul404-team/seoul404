import { LineIcon } from "../../../shared/ui/LineIcon";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useLocation } from "react-router";
import { useCard } from "../../collection";
import { gameByCode } from "../../games";
import type { Place } from "../data/catalog";
import { PlaceDetail } from "./PlaceDetail";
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

export function HotteokPlace({ place }: { place: Place }) {
  const { key } = useLocation();
  return <PlaceDetail place={place}><ReceivedItem key={key} place={place} /></PlaceDetail>;
}
