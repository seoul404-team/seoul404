import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { chapters } from "../../games";
import { areas, filterPlaces, filters, places, useTravel } from "../../places";
import { pinImage } from "../data/map";
import { featured, overviewPins } from "../data/seoul";
import { useMapView } from "../hooks/useMapView";
import { RecommendationSheet } from "./RecommendationSheet";

const categories = filters.filter((f) => f !== "카페/바");

// 2-1, 2-1b · 3455:48256, 48412. 시트 상태와 필터는 뒤로가기로 복원한다.
export function SeoulMap({ filter, onLocate }: { filter: string; onLocate: () => void }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { locked, saved, countDiscovered, discovered } = useTravel();
  const expanded = !!state?.expanded;
  const centered = !!state?.centered;
  const offset = centered || expanded ? 100 : 471;
  const map = useMapView({ left: ((1028 - 430 - offset) / 430) * 100, right: (offset / 430) * 100 });
  const category = categories.includes(filter) ? filter : "전체";
  const results = filterPlaces(places, category, saved);
  const pins = overviewPins(results, category);
  const listState = { area: "all", filter: category };

  function changeSheet(open: boolean) {
    map.reset();
    navigate(paths.discover, { replace: true, state: { ...state, expanded: open } });
  }

  return (
    <section className="sm-map" aria-label="서울 발견 지도" style={map.style} data-expanded={expanded}>
      <div
        className="sm-window"
        role="group"
        aria-label="지도 영역"
        tabIndex={0}
        {...map.controls}
        data-zoomed={map.view.zoom > 1}
        onClick={(e) => {
          if (expanded && e.target === e.currentTarget) changeSheet(false);
        }}
      >
        <div className="sm-layer" data-centered={centered || expanded}>
          {centered && (
            <span className="sm-position" role="img" aria-label="포포 · 내 위치">
              <img src="/v8/discover/position.svg" alt="" />
            </span>
          )}
          {pins.map(({ x, y, icon, district, target }) => {
            if (expanded && y >= 344) return null;
            const grouped = district && category !== "전체";
            const hidden = target && locked(target);
            const found = target
              ? discovered(target)
              : results.some((p) => p.area === district && discovered(p));
            const label = target
              ? hidden
                ? "숨은 명소 · " + target.hint
                : target.name
              : chapters[areas.indexOf(district!)] + (grouped ? " 장소 보기" : " 동네 보기");
            return (
              <Link
                className="sm-pin"
                data-discovered={found}
                key={target?.id ?? district}
                style={{ left: x, top: y }}
                aria-label={label}
                to={target ? href.place(target.id) : grouped ? paths.discover : href.district(district!)}
                state={{ area: district ?? target?.area, filter: category }}
              >
                <img src={pinImage(icon, found)} alt="" draggable={false} />
              </Link>
            );
          })}
        </div>
      </div>
      <header className="sm-head">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label="내 위치 확인"
          onClick={() => {
            map.reset();
            onLocate();
          }}
        >
          <LineIcon name="map-pin" />내 위치
        </button>
        <Link
          to={paths.placeList}
          state={listState}
          aria-label={expanded ? "열린 곳 목록" : "목록으로 보기"}
        >
          열린 곳 {countDiscovered(places)} / {places.length}
        </Link>
      </header>
      <nav className="sm-filters" aria-label="장소 필터">
        {categories.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === category}
            onClick={(e) => {
              e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
              map.reset();
              navigate(paths.discover, {
                replace: true,
                state: { ...state, filter: f, expanded: expanded || f === "저장한 곳" },
              });
            }}
          >
            {f}
          </button>
        ))}
      </nav>
      {!expanded && (
        <div className="sm-actions">
          <Link to={paths.guides} aria-label="여행 가이드">
            <img src="/v8/discover/guide.svg" alt="" />
          </Link>
          <button
            type="button"
            aria-label="내 위치"
            aria-haspopup="dialog"
            onClick={() => {
              map.reset();
              onLocate();
            }}
          >
            <LineIcon name="locate-fixed" />
          </button>
        </div>
      )}
      <RecommendationSheet
        expanded={expanded}
        changeSheet={changeSheet}
        filter={category}
        items={category === "전체" ? featured : results}
      />
    </section>
  );
}
