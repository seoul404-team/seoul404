import { useCallback } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { Dialog } from "../../../shared/ui/Dialog";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { photoIntent, PlaceVisual, usePlaceSheet, useSheetDrag, useTravel, type Place } from "../../places";
import "./mapPlaceList.scss";

export function MapPlaceList({ places, choose, close }: {
  places: readonly Place[];
  choose: (place: Place) => void;
  close: () => void;
}) {
  const { tr } = useDiscoveryCopy();
  const { locked } = useTravel();
  const title = places.length === 1 && places[0].game ? "숨은 명소" : "주변 장소";
  const { step, cycle } = usePlaceSheet();
  const { handleProps, sheetProps } = useSheetDrag(close, undefined, cycle);
  const show = useCallback((node: HTMLDialogElement | null) => {
    if (!node) return;
    if (node.showModal) node.showModal();
    else node.open = true;
    return () => node.close?.();
  }, []);
  const list = (
    <ul>
      {places.map(place => {
        const hidden = locked(place);
        return <li key={place.id}>
          <button type="button" onClick={() => choose(place)} {...photoIntent(hidden ? undefined : place.id, { gallery: true })}>
            <PlaceVisual place={place} src={hidden ? place.lockedThumb : undefined} alt="" />
            <span><strong>{tr(hidden ? place.hint : place.name)}</strong>
              <small>{tr(hidden ? "잠김" : place.category)}</small></span>
            <LineIcon name="chevron-right" size={16} />
          </button>
        </li>;
      })}
    </ul>
  );
  if (!places.some(p => p.game)) return (
    <div onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}>
      <Dialog label={tr(title)} closeLabel={tr("닫기")} close={close}>
        <div className="map-place-list"><h2>{tr(title)}</h2>{list}</div>
      </Dialog>
    </div>
  );

  return (
    <dialog className="rm-dialog rm-sheet map-hidden-list" aria-label={tr(title)}
      ref={show}
      onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <article className="map-place-list" data-step={step} {...sheetProps}>
        <h2><button type="button" className="sm-handle" data-sheet-grip aria-expanded={step > 0} {...handleProps}>
          <span>{tr(title)}</span>
        </button></h2>
        <button type="button" className="sm-close" aria-label={tr("닫기")} onClick={close}><LineIcon name="close" /></button>
        {step > 0 && list}
      </article>
    </dialog>
  );
}
