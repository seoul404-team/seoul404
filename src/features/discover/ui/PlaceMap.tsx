import { Link, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { chapters } from "../../games";
import { areas, filterPlaces, filters, places, unlock, useTravel } from "../../places";
import { namsanFocus } from "../data/map";
import { useMapView } from "../hooks/useMapView";
import { MapPins } from "./MapPins";
import "./PlaceMap.scss";

type Props = {
  area: string;
  filter: string;
  placeId?: string;
  directions: boolean;
  onLocate: () => void;
};

// 2-12 망원동 3455:48183, 남산 필터별 3455:51985–52375.
export function PlaceMap({ area, filter, placeId, directions, onLocate }: Props) {
  const navigate = useNavigate();
  // 그림 지도의 좌우 여분만큼 기본 배율에서도 이동할 수 있습니다.
  const map = useMapView(
    area === "namsan"
      ? { left: 29 / 4.3, right: 29 / 4.3 }
      : { left: (1028 - 430 - 100) / 4.3, right: 100 / 4.3 },
  );
  const { locked, saved, countDiscovered } = useTravel();
  const district = chapters[areas.indexOf(area)];
  const all = places.filter((p) => p.area === area);
  const list = filterPlaces(all, filter, saved);
  const focus = placeId ?? (area === "namsan" ? namsanFocus[filter] : undefined);
  const active = list.find((p) => p.id === focus) ?? list[0];
  const hidden = active && locked(active);
  const category = active?.tags.includes(filter)
    ? filter
    : hidden && active.clue
      ? active.clue.split(" · ")[1]
      : active?.category;
  const chips =
    area === "mangwon" && filter !== "카페/바" ? filters.filter((f) => f !== "카페/바") : filters;

  function update(nextFilter: string, showDirections = false) {
    navigate(paths.discover, {
      replace: true,
      state: {
        area,
        filter: nextFilter,
        placeId: nextFilter === filter ? active?.id : undefined,
        directions: showDirections,
      },
    });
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
          <MapPins area={area} filter={filter} list={list} active={active} />
        </div>
      </div>
      <header>
        <div>
          <Link to={href.district(area)}>{district}</Link>
          <Link to={paths.placeList} state={{ area, filter }}>
            열린 곳 {countDiscovered(all)} / {all.length}
          </Link>
        </div>
        <Link to={paths.guides}>여행 가이드</Link>
      </header>
      <nav aria-label="장소 필터">
        {chips.map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            onClick={(e) => {
              map.reset();
              update(f);
              e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
            }}
          >
            {f}
          </button>
        ))}
      </nav>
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
            <Link className="v-btn soft" to={href.place(active.id)} state={{ area, filter }}>
              정보 보기
            </Link>
            {hidden ? (
              <Link className="v-btn" to={href.place(active.id)} state={{ area, filter }}>
                길찾기
              </Link>
            ) : (
              <button
                className="v-btn"
                aria-pressed={directions}
                onClick={() => update(filter, !directions)}
              >
                길찾기
              </button>
            )}
          </div>
        </article>
      ) : (
        <article className="pm-card pm-empty" role="status">
          {filter === "저장한 곳" ? "이 동네에 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요"}
        </article>
      )}
    </section>
  );
}
