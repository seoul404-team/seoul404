import { useRef } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useSheetDrag, type usePlaceSheet, type Place } from "../../places";
import { useSheetExit } from "../../../shared/ui/sheetExit";
import { mapSheets } from "./mapArt";
import { MapCard } from "./MapCard";
import "./mapPlaceList.scss";

export function MapPlaceList({ places, steps, expand, close, distance }: {
  places: readonly Place[];
  steps: ReturnType<typeof usePlaceSheet>;
  expand: (place: Place) => void;
  close: () => void;
  distance: (place: Place) => string | undefined;
}) {
  const { tr } = useDiscoveryCopy();
  const title = tr(places.every(p => p.game) ? "숨은 명소" : "주변 장소");
  const { handleProps, sheetProps } = useSheetDrag(close, undefined, steps.cycle);
  const sheet = useRef<HTMLElement>(null);
  useSheetExit(sheet, mapSheets);
  const collapsed = steps.step === 0;
  const label = title + " · " + places.length;
  return (
    <section ref={sheet} className="sm-card sm-card-stack" role="dialog" aria-label={title} data-step={steps.step} {...sheetProps}>
      <button autoFocus className="tv-handle" aria-expanded={!collapsed} aria-label={label} {...handleProps}>
        {collapsed && <span>{label}</span>}
      </button>
      <button className="sm-close" aria-label={tr("닫기")} onClick={close}><LineIcon name="close" /></button>
      <div className="sm-stack-scroll" data-restore-scroll="pin-cards" hidden={collapsed}>
        {places.map(place => <MapCard key={place.id} inline place={place} reveal={false}
          close={close} expand={() => expand(place)} distance={distance(place)} />)}
      </div>
    </section>
  );
}
