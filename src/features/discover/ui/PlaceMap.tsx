import { Link, useNavigate } from "react-router";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { districtPhotos, filterPlaces, filters, hasMapPoint, namsanGroups, photoIntent, places, previewIntent, title, unlock, useTravel } from "../../places";
import { namsanFocus } from "../data/map";
import { useMapView } from "../hooks/useMapView";
import { MapPins } from "./MapPins";
import "./PlaceMap.scss";

type Props = {
  area: string;
  filter: string;
  placeId?: string;
  groupId?: string;
  directions: boolean;
  onLocate: () => void;
};

// 2-12 망원동 3638:79745, 남산 3638:85005.
export function PlaceMap({ area, filter, placeId, groupId, directions, onLocate }: Props) {
  const navigate = useNavigate();
  // 그림 지도의 좌우 여분만큼 기본 배율에서도 이동할 수 있습니다.
  const map = useMapView(
    area === "namsan"
      ? { left: 29 / 4.3, right: 29 / 4.3 }
      : { left: 100 / 4.3, right: 100 / 4.3 },
  );
  const { locked, isOpen, saved, countOpen } = useTravel();
  const district = title(area);
  const group = area === "namsan"
    ? namsanGroups.find((g) => g.id === groupId && (!placeId || g.ids.includes(placeId)))
    : undefined;
  const all = places.filter((p) => p.area === area && (!group || group.ids.includes(p.id)));
  const filtered = filterPlaces(all, filter, saved);
  // 저장 취소 등으로 이전 필터에서 빠진 장소도 사용자가 고른 대상은 유지한다.
  const preservePlace = placeId && all.some((p) => p.id === placeId) && !filtered.some((p) => p.id === placeId);
  const current = preservePlace ? "전체" : filter;
  const list = preservePlace ? all : filtered;
  const focus = placeId ?? (area === "namsan" ? namsanFocus[current] : undefined);
  const active = list.find((p) => p.id === focus)
    ?? list.find((p) => isOpen(p) && hasMapPoint(p.id))
    ?? list.find(isOpen)
    ?? list[0];
  const hidden = active && locked(active);
  const category = active?.category;
  const selection = { area, group: group?.id, filter: current };

  function update(nextFilter: string) {
    if (nextFilter === current) return;
    map.reset();
    navigate(paths.discover, { replace: true, state: { ...selection, filter: nextFilter } });
  }

  return (
    <section className="pm-map" aria-label="서울 발견 지도" data-area={area} style={map.style}>
      <div
        className="pm-window"
        data-zoomed={map.view.zoom > 1}
        tabIndex={0}
        aria-label="지도 영역"
        role="group"
        {...map.controls}
      >
        <div className="pm-layer">
          <MapPins {...selection} list={list} active={active} />
        </div>
      </div>
      <header>
        <div>
          <Link
            className="pm-overview"
            aria-label={group ? "남산 지도 보기" : "서울 지도 보기"}
            to={paths.discover}
            state={group ? { area } : { filter: current }}
          >
            <LineIcon name="chevron-right" size={20} />
          </Link>
          {group ? (
            <strong>{group.name}</strong>
          ) : (
            <Link to={href.district(area)} {...photoIntent(districtPhotos[area])}>{district}</Link>
          )}
          <Link to={paths.placeList} state={selection}>
            열린 곳 {countOpen(all)} / {all.length}
          </Link>
        </div>
        <Link to={paths.guides}>여행 가이드</Link>
      </header>
      <HorizontalScroll as="nav" aria-label="장소 필터" data-restore-scroll="filters">
        {filters.map((f) => (
          <button
            key={f}
            aria-pressed={current === f}
            onClick={(e) => {
              update(f);
              e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
            }}
          >
            {f}
          </button>
        ))}
      </HorizontalScroll>
      <button
        className="pm-locate"
        aria-label="내 위치"
        aria-haspopup="dialog"
        onClick={() => {
          map.reset();
          onLocate();
        }}
      >
        <span />
      </button>
      {active ? (
        <article className="pm-card" aria-live="polite">
          <h2>{hidden ? active.hint : active.name}</h2>
          <span>{active.game ? "숨은 명소" : "유명한 곳"}</span>
          <p>
            {district} · {category}
          </p>
          <p>
            {hidden ? unlock(active) : directions ? active.directions : (active.hours ?? active.hint)}
          </p>
          <div>
            <Link
              className={hidden ? "v-btn" : "v-btn soft"}
              to={href.place(active.id)}
              {...previewIntent(active, hidden)}
              state={{ ...selection, fromMap: true, selected: active.id }}
            >
              {hidden ? "잠금 해제 방법 보기" : "정보 보기"}
            </Link>
            {!hidden && (active.visitOnHold ? (
              <button className="v-btn" disabled>방문 보류</button>
            ) : (
              <a className="v-btn" href={active.mapUrl} target="_blank" rel="noopener noreferrer">
                길찾기
              </a>
            ))}
          </div>
        </article>
      ) : (
        <article className="pm-card pm-empty" role="status">
          {current === "저장한 곳" ? "이 동네에 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요"}
        </article>
      )}
    </section>
  );
}
