import { photoIntent, PlaceVisual, useTravel, type Place } from "../../places";
import { Shape } from "./SaveGroups";
import { mapIcon, type CategoryIcon } from "./mapArt";

const icons: Record<string,CategoryIcon> = { "먹거리":"bowl", "카페/바":"cup", "볼거리":"scope", "산책":"yarn" };

// 3916:28310–28331. 잠두봉 중심을 기준으로 해 두 번째 명소도 자기 위치에서 열린다.
const fragments = [
  [-69, -46, 14, -20], [-85, 4, 10, -45], [-64, 62, 16, 15],
  [74, -64, 12, -30], [93, -12, 16, -10], [79, 48, 10, -60],
  [-22, -76, 12, 30], [29, 81, 14, -25], [108, 34, 8, 0], [-38, 83, 8, -40],
] as const;

function UnlockEffect({ place }: { place: Place }) {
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

export function DiscoveryPin({ place, filter, top, left, selected, reveal, inactive, labelAbove, choose }: {
  place: Place; filter: string; top: number; left: number; selected: boolean; reveal: boolean; inactive?: boolean; choose: () => void;
  labelAbove?: boolean;
}) {
  const { locked, saved, groupFor } = useTravel();
  const hidden = locked(place);
  const group = !hidden && saved(place.id) ? groupFor(place.id) : undefined;
  const icon = place.id === "library" ? "book" : place.id === "market-shinheung" ? "bowl" : icons[place.category] ?? "scope";
  const name = hidden ? "숨은 명소" : place.name;
  return (
    <button className="sm-pin" inert={inactive} style={{ left, top }} data-tour={hidden ? "secret" : place.id === "tower" ? "place" : undefined} data-secret={!!place.game} data-locked={hidden}
      data-active={filter !== "전체" && !hidden && place.tags.includes(filter)}
      data-saved={!!group} data-reveal={reveal} aria-label={hidden ? name + " · " + place.hint : name}
      aria-pressed={selected} onClick={choose} {...photoIntent(hidden || inactive ? undefined : place.id)}>
      {selected && !place.game && <span className="sm-focus" style={{ backgroundImage: `url("${mapIcon("bubble")}")` }}>
        {place.id === "tower"
          ? <img alt="" className="sm-focus-tower" decoding="sync" src={mapIcon("focus")} />
          : <PlaceVisual place={place} alt="" decoding="sync" />}
      </span>}
      {place.game ? <span className="sm-secret">
        <PlaceVisual place={place} src={hidden ? place.lockedThumb : place.thumb} alt="" draggable={false} />
        {reveal && <UnlockEffect place={place} />}
      </span> : <span className="sm-dot">
        {group ? <Shape shape={group.shape} /> : <img src={mapIcon(icon)} alt="" />}
      </span>}
      {!reveal && group && place.game && <span className="sm-saved-badge"><Shape shape={group.shape} /></span>}
      {!reveal && <small data-above={labelAbove || undefined}>{name}</small>}
    </button>
  );
}
