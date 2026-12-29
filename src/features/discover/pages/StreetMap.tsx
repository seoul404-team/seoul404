import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useLocation, useNavigationType, useParams } from "react-router";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { byId, useTravel, type Place } from "../../places";
import { areaAtCenter, districtView, publicPoints } from "../data/discoveryPoints";
import { hiddenPinLabel, hiddenPreviewPoints } from "../data/hiddenPoints";
import { fetchMapPoints, type MapPoints } from "../data/mapPoints";
import { positionIcon } from "../data/map";
import { useMapHistory } from "../hooks/useMapHistory";
import { useStreetMap } from "../hooks/useStreetMap";
import { Tiles } from "../ui/Tiles";
import { gameIconSize, mapPinDensity } from "../model/discoveryPins";
import { inSeoul } from "../model/districtGeometry";
import {
  accuracyRadius, maxZoom, minZoomFor, project, screenProjection, seoul,
  visibleMapPosition, type Coordinates, type Fix, type MapSize, type View,
} from "../model/streetMap";
import { LocationPrompt } from "../ui/LocationPrompt";
import { MapCard } from "../ui/MapCard";
import { MapLocationContext } from "../ui/MapLocationContext";
import { MapPlaceList } from "../ui/MapPlaceList";
import { DiscoveryPin } from "../ui/DiscoveryPins";
import { OutsideSeoul } from "../ui/OutsideSeoul";
import "./streetMap.scss";

function mapPins(view: View, points: MapPoints, size: MapSize, selected?: Place) {
  const pins: { left: number; top: number; places: Place[] }[] = [];
  // 선택한 장소가 묶음의 기준점이 되도록 한다. 같은 건물의 다른 매장으로 중심을 옮기지 않는다.
  const ordered = [...points];
  const spacing = mapPinDensity(view.zoom).spacing;
  if (selected) ordered.sort(([a], [b]) => Number(b === selected.id) - Number(a === selected.id));
  const toScreen = screenProjection(view, size);
  for (const [id, point] of ordered) {
    const place = byId(id);
    if (!place || place.visitOnHold) continue;
    const { left, top } = toScreen(point);
    if (left < 0 || top < 0 || left > size.width || top > size.height) continue;
    const group = pins.find(pin => Math.abs(pin.left - left) < spacing + 18 && Math.abs(pin.top - top) < spacing + 12);
    if (group) group.places.push(place);
    else pins.push({ left, top, places: [place] });
  }
  return pins;
}

export function StreetMap() {
  const { tr, lang, back: backText } = useDiscoveryCopy();
  const { placeId } = useParams();
  const { back, isOpen } = useTravel();
  const selected = placeId ? byId(placeId) : undefined;
  const blocked = !!placeId && (!selected || !isOpen(selected));
  const [points, setPoints] = useState<MapPoints>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const history = useMapHistory();
  useEffect(() => {
    if (blocked) return;
    const request = new AbortController();
    const timeout = window.setTimeout(() => {
      request.abort();
      setFailed(true);
    }, 10000);
    fetchMapPoints(request.signal).then(
      (data) => { if (!request.signal.aborted) setPoints(data); },
      () => { if (!request.signal.aborted) setFailed(true); },
    ).finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      request.abort();
    };
  }, [attempt, blocked]);

  if (blocked) return <Missing />;
  const center = selected && !selected.visitOnHold ? points && (points.get(selected.id) ?? hiddenPreviewPoints.get(selected.id)) : undefined;
  // 상세 진입 시 첫 타일부터 목적지 중심으로 요청한다. 서울 전체 지도와 GPS는 조회를 기다리지 않는다.
  return (
    <section lang={lang} className="osm-map" aria-label={tr("실제 지도")}>
      {selected && !points && !failed ? (
        <header>
          <button aria-label={backText} onClick={back}><LineIcon name="chevron-left" /></button>
          <h1>{tr(selected.name)}</h1>
          <span role="status">{tr("위치 확인 중")}</span>
        </header>
      ) : (
        <MapView key={placeId} selected={selected} center={center} points={points} history={history} />
      )}
      {failed && (
        <div className="osm-issue" role="alert">
          {tr("장소 위치를 불러오지 못했어요")}
          <button className="v-retry" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>{tr("위치 다시 시도")}</button>
        </div>
      )}
    </section>
  );
}

function MapView({ selected, center, points, history }: {
  selected?: Place; center?: Coordinates; points?: MapPoints; history: ReturnType<typeof useMapHistory>;
}) {
  const { tr, fill, back: backText } = useDiscoveryCopy();
  const { back, locked } = useTravel();
  const { state } = useLocation();
  const navigation = useNavigationType();
  // 뒤로 가기, 앞으로 가기, 새로고침에서는 권한 요청을 재생하지 않는다.
  const [asking, setAsking] = useState(navigation === "PUSH" && state?.locate === true);
  const [fix, setFix] = useState<Fix>();
  const [outside, setOutside] = useState(false);
  const [nearby, setNearby] = useState<Place[]>([]);
  const { restored, remember } = history;
  const { view, size, controls, setView, focusOn, panTo, zoom, panned } = useStreetMap(restored?.view ?? (center ? project(center, 16) : seoul));
  const [active, setActive] = useState<Place>();
  const [expanded, setExpanded] = useState(false);
  const modal = expanded || (!!active && locked(active));
  function choose(place?: Place) {
    setActive(place);
    setExpanded(false);
    setNearby([]);
  }
  useLayoutEffect(() => remember({ view }), [remember, view]);

  function locate(position: Fix) {
    setAsking(false);
    if (!inSeoul(position)) {
      setOutside(true);
      return setView(districtView("gangnam", publicPoints, false, size));
    }
    setFix(position);
    // 정확도가 낮으면 오차 반경까지 볼 수 있도록 더 넓게 시작한다.
    let zoom = 17;
    while (zoom > seoul.zoom && accuracyRadius(position, zoom) > 160) zoom--;
    setView(project(position, zoom));
  }

  const radius = fix && accuracyRadius(fix, view.zoom);
  const position = visibleMapPosition(view, fix, 157, size.height - (active ? 360 : 34), size);
  const area = areaAtCenter(view, points ?? publicPoints);
  const maxLabels = mapPinDensity(view.zoom).labels;
  const available = useMemo(() => points && new Map([
    ...points, ...[...hiddenPreviewPoints].filter(([id]) => !points.has(id)),
  ]), [points]);
  const pins = available && !expanded ? mapPins(view, available, size, active ?? selected) : [];
  const names: { left: number; right: number; y: number }[] = [];
  return (
    <>
      <div
        className="osm-window"
        role="group"
        aria-label={"OpenStreetMap " + tr("지도 영역")}
        tabIndex={0}
        inert={modal}
        onClick={event => {
          if (event.target === event.currentTarget && !panned.current) choose();
        }}
        {...controls}
      >
        <Tiles view={view} size={size} />
        {pins.map(({ places, left, top }) => {
          const [place] = places;
          const current = (active ?? selected)?.id === place.id;
          const showList = places.length > 1 || !!place.game;
          const title = tr(locked(place) ? hiddenPinLabel : place.name);
          const labelWidth = Math.min(150, Array.from(title).length * 12 + 16);
          const name = { left: left - labelWidth / 2, right: left + labelWidth / 2, y: top };
          const showName = current || (names.length < maxLabels && !names.some(other =>
            Math.abs(other.y - name.y) < 22 && other.left < name.right && name.left < other.right));
          if (showName) names.push(name);
          return <DiscoveryPin key={place.id} place={place} filter="전체" left={left} top={top}
            label={showName ? { left: name.left, top: top + 25, width: labelWidth } : undefined}
            scale={place.game && !current ? gameIconSize(view.zoom) / 40 : undefined} selected={current} locked={locked(place)} illustrated={false} reveal={false}
            groupHint={showList ? fill("{} 목록", places.map(p => tr(locked(p) ? hiddenPinLabel : p.name)).join(", ")) : undefined}
            count={places.length}
            choose={() => {
              if (!showList) return choose(place);
              const point = available?.get(place.id);
              if (point) panTo(point);
              setActive(undefined);
              setNearby(places);
            }} />;
        })}
        {position && !expanded && (
          <div className="osm-position" role="img" aria-label={tr("포포 · 내 위치")} aria-description={tr("마지막으로 확인한 기기 위치")} style={position}>
            {!!radius && <span style={{ width: radius * 2, height: radius * 2 }} />}
            <img src={positionIcon} alt="" />
          </div>
        )}
      </div>
      <header inert={modal}>
        <button aria-label={backText} onClick={back}><LineIcon name="chevron-left" /></button>
        <div>
          <h1>{tr(center && selected ? selected.name : "실제 지도")}</h1>
          {selected && points && !center && !fix && (
            <p role="status">{tr(selected.visitOnHold ? "영업 확인 전 방문 보류" : selected.game
              ? "공개된 위치가 없어 서울 지도를 표시해요"
              : "이 장소는 좌표가 없어 서울 지도를 표시해요")}</p>
          )}
        </div>
        {fix && <span role="status">{tr("위치 정확도 약")} {Math.ceil(fix.accuracy).toLocaleString("ko-KR")}m</span>}
      </header>
      {!modal && <div className="osm-map-context">
        <MapLocationContext area={area} overview={view.zoom <= seoul.zoom}
          location={fix ? position ? "last" : "offscreen" : undefined} />
      </div>}
      <div className="osm-actions" inert={modal}>
        <button onClick={() => {
          choose();
          focusOn(center ? project(center, 16) : seoul);
        }}>
          {tr(center ? "장소로 돌아가기" : "서울 중심")}
        </button>
        <div>
          <button aria-label={tr("확대")} disabled={view.zoom === maxZoom} onClick={() => zoom(1)}><LineIcon name="plus" /></button>
          <button aria-label={tr("축소")} disabled={view.zoom <= minZoomFor(size)} onClick={() => zoom(-1)}><LineIcon name="minus" /></button>
          <button aria-label={tr("내 위치")} aria-haspopup="dialog" onClick={() => { choose(); setFix(undefined); setOutside(false); setAsking(true); }}>
            <LineIcon name="locate-fixed" />
          </button>
        </div>
      </div>
      {nearby.length ? <MapPlaceList places={nearby} close={() => setNearby([])} choose={choose} /> :
        active && <MapCard key={active.id} place={active} detail={expanded} reveal={false}
        close={() => choose()} expand={() => setExpanded(true)} collapse={() => setExpanded(false)} />}
      {outside && <OutsideSeoul close={() => setOutside(false)} />}
      {asking && <LocationPrompt close={() => setAsking(false)} locate={locate} />}
    </>
  );
}
