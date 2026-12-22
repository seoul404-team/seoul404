import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { canPrefetch, districtPhotos, getPlacePhoto, filterPlaces, filters, photoIntent, places, title, useTravel } from "../../places";
import { guideIcon, pinImage, positionIcon } from "../data/map";
import { featured, overviewPins } from "../data/seoul";
import { useMapView } from "../hooks/useMapView";
import { RecommendationSheet } from "./RecommendationSheet";

// 2-1, 2-1b · 3638:79806, 79950. 시트 상태와 필터는 뒤로가기로 복원한다.
export function SeoulMap({ filter, onLocate }: { filter: string; onLocate: () => void }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { saved, countOpen, isOpen } = useTravel();
  const expanded = !!state?.expanded;
  const centered = !!state?.centered;
  const map = useMapView({ left: 127 / 4.3, right: 127 / 4.3 });
  const results = filterPlaces(places, filter, saved);
  const pins = overviewPins(results);
  const listState = { area: "all", filter };

  useEffect(() => {
    if (filter !== "전체" || !canPrefetch()) return;
    // 추천 목록과 표지에서 함께 사용하는 세 장(약 101KB).
    for (const id of Object.values(districtPhotos)) if (id) void getPlacePhoto(id);
  }, [filter]);

  function changeSheet(open: boolean) {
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
          if (expanded && !map.panned.current && e.target === e.currentTarget) changeSheet(false);
        }}
      >
        <div className="sm-layer">
          {centered && (
            <span className="sm-position" role="img" aria-label="포포 · 내 위치">
              <img src={positionIcon} alt="" />
            </span>
          )}
          {pins.map((pin) => {
            const { x, y, icon } = pin;
            // 확대·이동 후에도 펼친 시트(상단 344px)가 덮는 핀은 탭 순서에서 제외한다.
            const { zoom, y: offsetY } = map.view;
            const centerY = 932 / 2;
            const top = centerY + (y + 22 - centerY) * zoom + (offsetY * 932) / 100;
            if (expanded && top + 52 > 344) return null;
            const { area, members } = pin;
            const found = members.some(isOpen);
            const grouped = filter !== "전체";
            const name = title(area);
            const label = name + (grouped ? " " + filter + " " + members.length + "곳 보기" : " 동네 보기");
            return (
              <Link
                className="sm-pin"
                data-discovered={found}
                key={area}
                style={{ left: x, top: y }}
                aria-label={label}
                to={grouped ? paths.placeList : href.district(area)}
                {...photoIntent(grouped ? undefined : districtPhotos[area])}
                state={{ area, filter }}
                draggable={false}
              >
                <img src={pinImage(icon, found)} alt="" draggable={false} />
                <span className="sm-pin-label">
                  {name}
                  {grouped && <b>{members.length}</b>}
                </span>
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
          열린 곳 {countOpen(places)} / {places.length}
        </Link>
      </header>
      <HorizontalScroll as="nav" className="sm-filters" data-restore-scroll="filters" aria-label="장소 필터">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === filter}
            onClick={(e) => {
              e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
              if (f === filter) return;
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
      </HorizontalScroll>
      {!expanded && (
        <div className="sm-actions">
          <Link to={paths.guides} aria-label="여행 가이드">
            <img src={guideIcon} alt="" />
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
        filter={filter}
        items={filter === "전체" ? featured() : results}
      />
    </section>
  );
}
