import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import type { CSSProperties } from "react";
import { photoIntent, PlaceVisual, useTravel, type Place } from "../../places";
import { hiddenPinLabel } from "../data/hiddenPoints";
import { Shape } from "./SaveGroups";
import { mapIcon, type CategoryIcon } from "./mapArt";

const icons: Record<string,CategoryIcon> = { "먹거리":"bowl", "카페/바":"cup", "볼거리":"scope", "산책":"yarn" };

// 3916:28310–28331. 잠두봉 중심을 기준으로 해 두 번째 명소도 자기 위치에서 열린다.
const fragments = [
  [-69, -46, 14, -20], [-85, 4, 10, -45], [-64, 62, 16, 15],
  [74, -64, 12, -30], [93, -12, 16, -10], [79, 48, 10, -60],
  [-22, -76, 12, 30], [29, 81, 14, -25], [108, 34, 8, 0], [-38, 83, 8, -40],
] as const;

export function UnlockEffect({ place }: { place: Place }) {
  return <>
    <span className="sm-mask" aria-hidden="true">
      <PlaceVisual place={place} src={place.lockedThumb} alt="" draggable={false} />
    </span>
    {fragments.map(([x, y, size, angle]) => (
      <i key={x} aria-hidden="true" style={{
        width: size, height: size, transform: "translate(" + x + "px," + y + "px) rotate(" + angle + "deg)",
      }} />
    ))}
    <span className="sm-spark" aria-hidden="true" style={{ transform: "translate(116px,-92px)" }} />
    <span className="sm-spark" aria-hidden="true" style={{ transform: "translate(-74px,-26px)" }} />
    <span className="sm-spark" aria-hidden="true" style={{ transform: "translate(-66px,138px)" }} />
  </>;
}

export function DiscoveryPin({ place, filter, top, left, label, illustrated, compact, scale, selected, reveal, locked, groupHint, count = 1, inactive, choose }: {
  place: Place; filter: string; top: number; left: number; selected: boolean; reveal: boolean; inactive?: boolean; choose: () => void;
  illustrated: boolean; compact?: boolean; scale?: number; locked: boolean; groupHint?: string; count?: number;
  label?: { left: number; top: number; width: number };
}) {
  const { tr } = useDiscoveryCopy();
  const { saved, groupFor } = useTravel();
  const group = !locked && saved(place.id) ? groupFor(place.id) : undefined;
  const activeCategory = Object.hasOwn(icons, filter) && place.tags.includes(filter);
  const category = activeCategory && !group ? filter : place.category;
  const name = tr(locked ? hiddenPinLabel : place.name);
  const icon = place.id === "library" ? "book" : place.id === "market-shinheung" ? "bowl" : icons[place.category] ?? "scope";
  const squarePin = !!place.game || illustrated;
  return (
    <button className="sm-pin" inert={inactive} style={{ left, top, "--pin-scale": scale } as CSSProperties} data-tour={locked ? "secret" : place.id === "tower" ? "place" : undefined} data-secret={!!place.game}
      data-illustrated={illustrated} data-pin-category={category}
      aria-haspopup={groupHint || locked ? "dialog" : undefined} aria-description={groupHint ?? (group ? tr("저장됨") : undefined)}
      data-active={activeCategory}
      data-saved={!!group} data-reveal={reveal} data-locked={locked} aria-label={locked ? name + " · " + tr("잠김") : name}
      aria-pressed={selected} onClick={choose} {...photoIntent(inactive || locked ? undefined : place.id, { gallery: count === 1 })}>
      {squarePin ? <span className={place.game ? "sm-secret" : "sm-pixel"} data-compact={compact}>
        <PlaceVisual place={place} src={locked ? place.lockedThumb : undefined} alt="" draggable={false} />
        {reveal && <UnlockEffect place={place} />}
      </span> : selected ? <span className="sm-focus" style={{ backgroundImage: `url("${mapIcon("bubble")}")` }}>
        <PlaceVisual place={place} alt="" decoding="sync" />
      </span> : <span className="sm-dot">
        {group ? <Shape shape={group.shape} /> : <span className="sm-category-icon" aria-hidden="true"
          style={{ maskImage: `url("${mapIcon(icon)}")` }} />}
      </span>}
      {!selected && group && squarePin && <span className="sm-saved-badge"><Shape shape={group.shape} /></span>}
      {count > 1 && <span className="sm-pin-count" aria-hidden="true">{count}</span>}
      {!reveal && label && <small style={{
        left: label.left - left + 22, top: label.top - top + 22, width: label.width,
      }}>{name}</small>}
    </button>
  );
}
