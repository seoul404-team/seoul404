import type { CSSProperties } from "react";
import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { namsanGroups, PlaceVisual, previewIntent, title, useTravel, type Place } from "../../places";
import { mapPoint } from "../data/map";
import { overviewPins } from "../data/seoul";

type Props = {
  area: string;
  filter: string;
  group?: string;
  list: Place[];
  active?: Place;
};

export function MapPins({ area, filter, group, list, active }: Props) {
  const { isOpen } = useTravel();
  const grouped = !group && area === "namsan" && filter === "전체";
  // 미해금 장소의 개별 좌표는 지도에 표시하지 않는다.
  const open = list.filter(isOpen);
  const pins = grouped ? open.filter((p) => p.game || p.id === "tower" || p === active) : open;

  // 개별 좌표가 없으면 서울 개요도의 동네 위치만 표시한다.
  if (!grouped && open.length && !open.some((p) => mapPoint(p.id))) {
    const [district] = overviewPins(open);
    if (!district) return null;
    return (
      <Link
        className="pm-group pm-district"
        style={{ left: district.x + 22, top: district.y }}
        to={paths.placeList}
        state={{ area, filter, group }}
        aria-label={title(area) + " " + filter + " 장소 목록"}
        draggable={false}
      >
        {title(area)}<span>{list.length}</span>
      </Link>
    );
  }

  return (
    <>
      {grouped &&
        namsanGroups.map(({ id, name, ids, x, y }) => {
          const count = list.filter((place) => ids.includes(place.id)).length;
          // 같은 자리에 구역 버튼과 선택한 장소 핀을 겹쳐 놓지 않는다.
          if (!count || (active && isOpen(active) && mapPoint(active.id) && ids.includes(active.id))) return null;
          return (
            <Link
              key={id}
              className="pm-group"
              style={{ left: x, top: y }}
              to={paths.placeList}
              state={{ area, filter, group: id }}
            >
              {name}<span>{count}</span>
            </Link>
          );
        })}
      {pins.map((p) => {
        const point = mapPoint(p.id);
        if (!point) return null;
        const [x, top] = point;
        const left = grouped && p.id === "tower" ? 205 : x;
        const selected = active === p;
        const textOnly = area === "mangwon" || p.thumb.endsWith("/Pin.svg") || (grouped && !p.game);
        return (
          <Link
            key={p.id}
            to={href.place(p.id)}
            {...previewIntent(p)}
            state={{ area, filter, group, fromMap: true, selected: active?.id }}
            aria-label={p.name}
            aria-current={selected ? "location" : undefined}
            data-discovered={true}
            className="pm-pin"
            draggable={false}
            style={{ left, top, "--pin-x": left + "px" } as CSSProperties}
          >
            {textOnly ? (
              <span className="pm-label">{p.name}</span>
            ) : (
              <>
                <PlaceVisual className="pm-thumb" place={p} alt="" draggable={false} />
                {selected && (
                  <span className="pm-caption" data-above={top > 566}>
                    {p.name}
                  </span>
                )}
              </>
            )}
          </Link>
        );
      })}
    </>
  );
}
