import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useEffect, useState, type CSSProperties } from "react";
import { photoIntent, PlaceVisual, type Place } from "../../places";
import type { SaveGroup } from "../../progress";
import { hiddenPinLabel } from "../data/hiddenPoints";
import { categoryIcons, chipColors, mapIcon, pinIcon, placeIcon } from "./mapArt";


export function DiscoveryPin({ place, filter, top, left, label, scale, selected, reveal, locked, groupHint, tap, group, inactive, choose }: {
  place: Place; filter: string; top: number; left: number; selected: boolean; reveal: boolean; inactive?: boolean; choose: () => void;
  scale?: number; locked: boolean; groupHint?: string; tap?: number; group?: SaveGroup;
  label?: { left: number; top: number; width: number };
}) {
  const { tr } = useDiscoveryCopy();
  // 고르거나 닫은 직후에만 크기를 서서히 바꾼다. 지도를 확대할 때는 핀이 바로 따라온다.
  const [sized, setSized] = useState(selected);
  useEffect(() => {
    if (sized === selected) return;
    const timer = window.setTimeout(() => setSized(selected), 460);
    return () => clearTimeout(timer);
  }, [selected, sized]);
  const activeCategory = Object.hasOwn(categoryIcons, filter) && place.tags.includes(filter);
  const category = activeCategory && !group ? filter : place.category;
  const savedShape = group && <span className="sm-saved-shape" aria-hidden="true" style={{ maskImage: `url("${pinIcon(group.shape)}")` }} />;
  const name = tr(locked ? hiddenPinLabel : place.name);
  // 두 카테고리에 속한 장소도 고른 칩과 같은 아이콘으로 그린다.
  const icon = activeCategory ? categoryIcons[filter] : placeIcon(place);
  return (
    <button className="sm-pin" inert={inactive} style={{ left, top, "--pin-scale": scale, "--pin-tap": tap && tap + "px", "--pin-light": place.game ? undefined : activeCategory ? chipColors[filter] : selected ? chipColors[place.category] : undefined } as CSSProperties} data-tour={locked ? "secret" : place.id === "tower" ? "place" : undefined} data-secret={!!place.game}
      data-pin-category={category}
      aria-haspopup={groupHint || locked ? "dialog" : undefined} aria-description={groupHint ?? (group ? tr("저장됨") : undefined)}
      data-active={activeCategory} data-sizing={sized !== selected || undefined}
      data-saved={!!group} data-reveal={reveal} data-locked={locked} aria-label={locked ? name + " · " + tr("잠김") : name}
      aria-pressed={selected} onClick={choose} {...photoIntent(inactive || locked ? undefined : place.id, { gallery: !groupHint })}>
      {place.game ? <span className="sm-secret">
        <PlaceVisual place={place} src={locked ? place.lockedThumb : undefined} alt="" draggable={false} />
      </span> : <span className="sm-dot">
        {savedShape || <span className="sm-category-icon" aria-hidden="true"
          style={{ maskImage: `url("${mapIcon(icon)}")` }} />}
      </span>}
      {!selected && group && place.game && <span className="sm-saved-badge">{savedShape}</span>}
      {!reveal && label && <small style={{
        left: label.left - left + 22, top: label.top - top + 22, width: label.width,
      }}>{name}</small>}
    </button>
  );
}
