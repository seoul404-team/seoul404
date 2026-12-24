import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { namsanGroups, PlaceVisual, previewIntent, title, useTravel, type Place } from "../../places";
import { mapPoint } from "../data/map";

type Props = {
  area: string;
  filter: string;
  group?: string;
  list: Place[];
  active?: Place;
  districtPoint?: { x: number; y: number };
  openPin: (places: Place[]) => void;
};

export function MapPins({ area, filter, group, list, active, districtPoint, openPin }: Props) {
  const { tr, fill } = useDiscoveryCopy();
  const { isOpen, saved } = useTravel();
  const grouped = !group && area === "namsan" && filter === "전체";
  // 잠긴 명소는 남산 필터 시안에 제공된 도식 위치에서만 물음표로 표시한다.
  const open = list.filter(isOpen);
  const showHints = area === "namsan" && !group && filter !== "전체" && filter !== "저장한 곳";
  const pins = showHints ? list : grouped ? open.filter((p) => p.game || p.id === "tower" || p === active) : open;

  // 개별 좌표가 없으면 서울 개요도의 동네 위치만 표시한다.
  if (districtPoint) {
    return (
      <Link
        className="pm-group pm-district"
        style={{ left: districtPoint.x, top: districtPoint.y }}
        to={href.districtPlaces(area)}
        state={{ filter, group }}
        aria-label={fill("{} 장소 목록", tr(title(area)) + " " + tr(filter))}
        aria-description={tr("동네 위치")}
        draggable={false}
      >
        <small>{tr("동네 위치")}</small>
        {tr(title(area))}<span>{list.length}</span>
      </Link>
    );
  }

  return (
    <>
      {grouped &&
        namsanGroups.map(({ id, name, ids, x, y }) => {
          const matches = list.filter((place) => ids.includes(place.id));
          const count = matches.length;
          // 같은 자리에 구역 버튼과 선택한 장소 핀을 겹쳐 놓지 않는다.
          if (!count || (active && isOpen(active) && mapPoint(active.id) && ids.includes(active.id))) return null;
          return (
            <button key={id} className="pm-group" style={{ left: x, top: y }}
              aria-haspopup="dialog" onClick={() => openPin(matches)}>
              {tr(name)}<span>{count}</span>
            </button>
          );
        })}
      {pins.map((p) => {
        const point = mapPoint(p.id);
        if (!point) return null;
        const [x, top] = point;
        const left = grouped && p.id === "tower" ? 205 : x;
        const selected = active?.id === p.id;
        if (!isOpen(p)) return (
          <button key={p.id} className="pm-pin pm-question" type="button" aria-haspopup="dialog"
            onClick={() => openPin([p])} aria-label={tr("숨은 명소") + " · " + tr(p.hint)}
            aria-current={selected ? "location" : undefined} style={{ left, top }}>?</button>
        );
        const textOnly = area === "mangwon" || p.thumb.endsWith("/Pin.svg");
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => openPin([p])}
            aria-haspopup={p.game ? "dialog" : undefined}
            {...previewIntent(p)}
            aria-label={tr(p.name)}
            aria-current={selected ? "location" : undefined}
            data-discovered={true}
            data-saved={saved(p.id)}
            data-pin-category={p.category}
            className="pm-pin"
            draggable={false}
            style={{ left, top, "--pin-x": left + "px" } as CSSProperties}
          >
            {textOnly ? (
              <span className="pm-label">{tr(p.name)}</span>
            ) : (
              <>
                <PlaceVisual className="pm-thumb" place={p} alt="" draggable={false} />
                {selected && (
                  <span className="pm-caption" data-above={top > 566}>
                    {tr(p.name)}
                  </span>
                )}
              </>
            )}
          </button>
        );
      })}
    </>
  );
}
