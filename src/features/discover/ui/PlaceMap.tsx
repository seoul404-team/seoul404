import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { href, paths } from "../../../shared/navigation/paths";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { districtPhotos, filterPlaces, filters, hasMapPoint, namsanGroups, photoIntent, places, previewIntent, title, unlock, usePlaceProse, useTravel, type Place } from "../../places";
import { overviewPins } from "../data/seoul";
import { namsanFocus } from "../data/map";
import { useMapView } from "../hooks/useMapView";
import { MapPins } from "./MapPins";
import { MapCard } from "./MapCard";
import { MapPlaceList } from "./MapPlaceList";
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
  const { tr, lang, unlockText, hoursText } = useDiscoveryCopy();
  const navigate = useNavigate();
  const { pathname, key } = useLocation();
  const { locked, isOpen, saved, countOpen } = useTravel();
  const [selected, setSelected] = useState<Place>();
  const [expanded, setExpanded] = useState(false);
  const [nearby, setNearby] = useState<Place[]>([]);
  const modal = expanded || (!!selected && locked(selected));
  function choose(place?: Place) {
    setSelected(place);
    setExpanded(false);
    setNearby([]);
  }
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
  const prose = usePlaceProse(active);
  const hidden = active && locked(active);
  const category = active?.tags.includes(current)
    ? current
    : active?.location?.split(" · ")[1] ?? active?.category;
  const selection = { group: group?.id, filter: current };
  const pin = active && !hidden && !hasMapPoint(active.id) ? overviewPins([active])[0] : undefined;
  // 개요도 핀의 중심을 필터 아래와 카드 위 사이(160~632px)에 맞춘다.
  const districtPoint = pin && { x: pin.x + 22, y: pin.y + 22 };
  const margin = (area === "namsan" ? 29 : 100) / 4.3;
  const map = useMapView({ left: margin, right: margin }, districtPoint && {
    zoom: 2,
    x: (215 - districtPoint.x) * 2 / 4.3,
    y: ((466 - districtPoint.y) * 2 - 70) / 9.32,
  });

  function update(nextFilter: string) {
    if (nextFilter === current) return;
    choose();
    map.reset();
    navigate(href.districtMap(area), { replace: true, state: { ...selection, filter: nextFilter } });
  }

  return (
    <section lang={lang} className="pm-map" aria-label={tr("서울 발견 지도")} data-area={area} style={map.style}>
      <div
        className="pm-window"
        data-zoomed={map.view.zoom > 1}
        tabIndex={0}
        inert={modal}
        aria-label={tr("지도 영역")}
        role="group"
        onClick={event => {
          if (event.target === event.currentTarget && !map.panned.current) choose();
        }}
        {...map.controls}
      >
        <div className="pm-layer">
          <MapPins area={area} districtPoint={districtPoint} {...selection} list={list} active={selected ?? active}
            openPin={pins => {
              if (pins.length > 1 || pins[0]?.game) {
                setSelected(undefined);
                setNearby(pins);
              } else choose(pins[0]);
            }} />
        </div>
      </div>
      <header inert={modal}>
        <div>
          <Link
            className="pm-overview"
            aria-label={tr(group ? "남산 지도 보기" : "서울 지도 보기")}
            to={group ? href.districtMap(area) : paths.discover}
            state={{ filter: current }}
          >
            <LineIcon name="chevron-right" size={20} />
          </Link>
          {group ? (
            <strong>{tr(group.name)}</strong>
          ) : (
            <Link to={href.district(area)} {...photoIntent(districtPhotos[area])}>{tr(district)}</Link>
          )}
          <Link to={href.districtPlaces(area)} state={selection}>
            {tr("열린 곳")} {countOpen(all)} / {all.length}
          </Link>
        </div>
        <Link to={paths.guides} state={{ area }}>{tr("여행 가이드")}</Link>
      </header>
      <HorizontalScroll as="nav" aria-label={tr("장소 필터")} data-restore-scroll="filters" inert={modal}>
        {filters.map((f) => (
          <button
            key={f}
            aria-pressed={current === f}
            onClick={(e) => {
              update(f);
              e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
            }}
          >
            {tr(f)}
          </button>
        ))}
      </HorizontalScroll>
      <Link
        className="dm-street"
        inert={modal}
        to={active && !hidden ? href.streetPlace(active.id) : paths.streetMap}
      >
        {tr("실제 지도")}
      </Link>
      <button
        className="pm-locate"
        disabled={modal}
        aria-label={tr("내 위치")}
        aria-haspopup="dialog"
        onClick={onLocate}
      >
        <LineIcon name="locate-fixed" />
      </button>
      {nearby.length ? <MapPlaceList places={nearby} choose={choose} close={() => setNearby([])} /> :
        selected ? <MapCard key={selected.id} place={selected} detail={expanded} reveal={false}
        close={() => choose()} expand={() => setExpanded(true)} collapse={() => setExpanded(false)} /> : active ? (
        <article className="pm-card" aria-live="polite">
          <h2>{tr(hidden ? active.hint : active.name)}</h2>
          <span>{tr(active.game ? "숨은 명소" : "유명한 곳")}</span>
          <p>
            {tr(district)} · {tr(category)}
          </p>
          <p>
            {hidden ? unlockText(unlock(active), active.game, active.minStars) : directions ? prose.directions : (active.hours ? hoursText(active.hours) : tr(active.hint))}
          </p>
          <div>
            <Link
              className={hidden ? "v-btn" : "v-btn soft"}
              to={href.place(active.id)}
              {...previewIntent(active, hidden)}
              state={{ ...selection, fromMap: pathname, fromMapKey: key }}
            >
              {tr(hidden ? "잠금 해제 방법 보기" : "정보 보기")}
            </Link>
            {!hidden && (active.visitOnHold ? (
              <button className="v-btn" disabled>{tr("방문 보류")}</button>
            ) : (
              <a className="v-btn" href={active.mapUrl} target="_blank" rel="noopener noreferrer">
                {tr("길찾기")}
              </a>
            ))}
          </div>
        </article>
      ) : (
        <article className="pm-card pm-empty" role="status">
          {tr(current === "저장한 곳" ? "이 동네에 저장한 곳이 없어요" : "이 조건에 맞는 곳이 없어요")}
        </article>
      )}
    </section>
  );
}
