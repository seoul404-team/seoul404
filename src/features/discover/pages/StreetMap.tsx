import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigationType, useParams } from "react-router";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { byId, useTravel, type Place } from "../../places";
import { areaAtCenter, publicPoints } from "../data/discoveryPoints";
import { hiddenPinLabel, hiddenPreviewPoints } from "../data/hiddenPoints";
import { fetchMapPoints, type MapPoints } from "../data/mapPoints";
import { positionIcon } from "../data/map";
import { useMapHistory } from "../hooks/useMapHistory";
import { useStreetMap } from "../hooks/useStreetMap";
import { styleMapTile } from "../model/mapDesign";
import { mapPinDensity } from "../model/discoveryPins";
import {
  accuracyRadius, atTileZoom, maxZoom, minZoom, project, screenPoint, seoul,
  tileSize, visibleMapPosition, visibleTiles, type Coordinates, type Fix, type MapSize, type View,
} from "../model/streetMap";
import { LocationPrompt } from "../ui/LocationPrompt";
import { MapCard } from "../ui/MapCard";
import { MapLocationContext } from "../ui/MapLocationContext";
import { MapPlaceList } from "../ui/MapPlaceList";
import { DiscoveryPin } from "../ui/DiscoveryPins";
import "./streetMap.scss";

const Tile = memo(function Tile({ src, left, top, quiet, onReady, onError }: {
  src: string; left: number; top: number; quiet: boolean; onReady: (src: string) => void; onError: (src: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const simplify = quiet && !fallback;
  // 같은 타일을 옮기는 동안에는 다시 그리지 않는다.
  function load(image: HTMLImageElement) {
    try {
      const ctx = canvas.current?.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(image, 0, 0, tileSize, tileSize);
        const pixels = ctx.getImageData(0, 0, tileSize, tileSize);
        styleMapTile(pixels.data, tileSize);
        ctx.putImageData(pixels, 0, 0);
      }
      onReady(src);
    } catch {
      setFallback(true);
    }
  }
  return <>
    <img key={String(simplify)} className="osm-tile" crossOrigin={simplify ? "anonymous" : undefined}
      src={src} alt="" width={tileSize} height={tileSize} style={{ left, top }} draggable={false}
      referrerPolicy="strict-origin-when-cross-origin"
      onLoad={event => load(event.currentTarget)}
      onError={simplify ? () => setFallback(true) : () => onError(src)} />
    {simplify && <canvas ref={canvas} aria-hidden="true" width={tileSize} height={tileSize} style={{ left, top }} />}
  </>;
});

export function Tiles({ view, size, quiet = false }: { view: View; size: MapSize; quiet?: boolean }) {
  const { tr } = useDiscoveryCopy();
  const [failed, setFailed] = useState(new Set<string>());
  const [loaded, setLoaded] = useState(new Set<string>());
  const zoom = Math.round(view.zoom);
  const [levels, setLevels] = useState<{ current: number; previous?: number }>({ current: zoom });
  if (levels.current !== zoom) setLevels({ current: zoom, previous: levels.current });
  const layer = (level: number) => {
    const scale = 2 ** (view.zoom - level);
    const tiles = visibleTiles(atTileZoom(view, level), { width: size.width / scale, height: size.height / scale });
    return { level, scale, tiles };
  };
  const current = layer(zoom);
  const needsFallback = current.tiles.some(({ src }) => !loaded.has(src));
  const previous = needsFallback && levels.previous !== undefined && levels.previous !== zoom ? layer(levels.previous) : undefined;
  const available = previous?.tiles.filter(({ src }) => loaded.has(src));

  const markLoaded = useCallback((src: string) => {
    setLoaded(known => {
      if (known.has(src)) return known;
      const next = new Set(known).add(src);
      if (next.size > 128) next.delete(next.values().next().value!);
      return next;
    });
  }, []);
  const markFailed = useCallback((src: string) => setFailed(known => new Set(known).add(src)), []);

  return (
    <>
      {/* 새 배율이 로드되는 동안 이미 받은 타일을 확대·축소해 빈 화면을 막는다. */}
      {[...(previous && available?.length ? [{ ...previous, tiles: available }] : []), current].map(({ level, scale, tiles }) => {
        const origin = tiles[0];
        if (!origin) return null;
        // 타일 간 위치는 고정하고 지도 이동은 레이어의 transform 한 곳에 반영한다.
        const transform = `translate3d(${origin.left * scale}px, ${origin.top * scale}px, 0) scale(${scale})`;
        return (
          <div className="osm-tile-layer" key={level} style={{ transform }}>
            {tiles.map(({ src, left, top }) => !failed.has(src) && (
              <Tile key={src} src={src} left={Math.round(left - origin.left)} top={Math.round(top - origin.top)}
                quiet={quiet} onReady={markLoaded} onError={markFailed} />
            ))}
          </div>
        );
      })}
      {current.tiles.some(({ src }) => failed.has(src)) && (
        <div className="osm-issue" role="status">
          {tr("지도 일부를 불러오지 못했어요")}
          <button onClick={() => setFailed(new Set())}>{tr("다시 시도")}</button>
        </div>
      )}
    </>
  );
}

function mapPins(view: View, points: MapPoints, size: MapSize, selected?: Place) {
  const pins: { left: number; top: number; places: Place[] }[] = [];
  // 선택한 장소가 묶음의 기준점이 되도록 한다. 같은 건물의 다른 매장으로 중심을 옮기지 않는다.
  const ordered = [...points];
  const spacing = mapPinDensity(view.zoom).spacing;
  if (selected) ordered.sort(([a], [b]) => Number(b === selected.id) - Number(a === selected.id));
  for (const [id, point] of ordered) {
    const place = byId(id);
    if (!place || place.visitOnHold) continue;
    const { left, top } = screenPoint(view, point, size);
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
          <button aria-label={backText} onClick={back}><LineIcon name="chevron-right" size={20} /></button>
          <h1>{tr(selected.name)}</h1>
          <span role="status">{tr("위치 확인 중")}</span>
        </header>
      ) : (
        <MapView key={placeId} selected={selected} center={center} points={points} history={history} />
      )}
      {failed && (
        <div className="osm-issue" role="alert">
          {tr("장소 위치를 불러오지 못했어요")}
          <button onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>{tr("위치 다시 시도")}</button>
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
    setFix(position);
    setAsking(false);
    // 정확도가 낮으면 오차 반경까지 볼 수 있도록 더 넓게 시작한다.
    let zoom = 17;
    while (zoom > minZoom && accuracyRadius(position, zoom) > 160) zoom--;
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
            selected={current} locked={locked(place)} illustrated={false} reveal={false}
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
        <button aria-label={backText} onClick={back}><LineIcon name="chevron-right" size={20} /></button>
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
          <button aria-label={tr("확대")} disabled={view.zoom === maxZoom} onClick={() => zoom(1)}>+</button>
          <button aria-label={tr("축소")} disabled={view.zoom === minZoom} onClick={() => zoom(-1)}>−</button>
          <button aria-label={tr("내 위치")} aria-haspopup="dialog" onClick={() => { choose(); setFix(undefined); setAsking(true); }}>
            <LineIcon name="locate-fixed" />
          </button>
        </div>
      </div>
      {nearby.length ? <MapPlaceList places={nearby} close={() => setNearby([])} choose={choose} /> :
        active && <MapCard key={active.id} place={active} detail={expanded} reveal={false}
        close={() => choose()} expand={() => setExpanded(true)} collapse={() => setExpanded(false)} />}
      {asking && <LocationPrompt close={() => setAsking(false)} locate={locate} />}
    </>
  );
}
