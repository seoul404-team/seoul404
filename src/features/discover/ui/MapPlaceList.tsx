import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Dialog } from "../../../shared/ui/Dialog";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { photoIntent, PlaceVisual, useTravel, type Place } from "../../places";
import "./mapPlaceList.scss";

export function MapPlaceList({ places, choose, close }: {
  places: readonly Place[];
  choose: (place: Place) => void;
  close: () => void;
}) {
  const { tr } = useDiscoveryCopy();
  const { locked } = useTravel();
  const title = places.length === 1 && places[0].game ? "숨은 명소" : "주변 장소";
  return (
    <div onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}>
      <Dialog label={tr(title)} closeLabel={tr("닫기")} close={close}>
        <div className="map-place-list">
          <h2>{tr(title)}</h2>
          <ul>
            {places.map(place => {
              const hidden = locked(place);
              return <li key={place.id}>
                <button type="button" onClick={() => choose(place)} {...photoIntent(hidden ? undefined : place.id, { gallery: true })}>
                  <PlaceVisual place={place} src={hidden ? place.lockedThumb : undefined} alt="" />
                  <span><strong>{tr(hidden ? place.hint : place.name)}</strong>
                    <small>{tr(hidden ? "잠김" : place.category)}</small></span>
                  <LineIcon name="chevron-right" size={18} />
                </button>
              </li>;
            })}
          </ul>
        </div>
      </Dialog>
    </div>
  );
}
