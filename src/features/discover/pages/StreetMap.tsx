import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigationType, useParams } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { Missing } from "../../../shared/ui/Missing";
import { byId, PlaceVisual, useTravel, type Place } from "../../places";
import { fetchMapPoints, type MapPoints } from "../data/mapPoints";
import { positionIcon } from "../data/map";
import { useStreetMap } from "../hooks/useStreetMap";
import { styleMapTile } from "../model/mapDesign";
import {
  accuracyRadius, maxZoom, minZoom, project, screenPoint, seoul,
  tileSize, viewport, visibleTiles, type Coordinates, type Fix, type View,
} from "../model/streetMap";
import { LocationPrompt } from "../ui/LocationPrompt";
import "./streetMap.scss";

function Tile({ src, left, top, quiet, onError }: {
  src: string; left: number; top: number; quiet: boolean; onError: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const simplify = quiet && !fallback;
  // 같은 타일을 옮기는 동안에는 다시 그리지 않는다.
  function draw(image: HTMLImageElement) {
    const ctx = canvas.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    try {
      ctx.drawImage(image, 0, 0, tileSize, tileSize);
      const pixels = ctx.getImageData(0, 0, tileSize, tileSize);
      styleMapTile(pixels.data, tileSize);
      ctx.putImageData(pixels, 0, 0);
    } catch {
      setFallback(true);
    }
  }
  return <>
    <img key={String(simplify)} className="osm-tile" crossOrigin={simplify ? "anonymous" : undefined}
      src={src} alt="" width={tileSize} height={tileSize} style={{ left, top }} draggable={false}
      referrerPolicy="strict-origin-when-cross-origin"
      onLoad={simplify ? event => draw(event.currentTarget) : undefined}
      onError={simplify ? () => setFallback(true) : onError} />
    {simplify && <canvas ref={canvas} aria-hidden="true" width={tileSize} height={tileSize} style={{ left, top }} />}
  </>;
}

export function Tiles({ view, quiet = false }: { view: View; quiet?: boolean }) {
  const [failed, setFailed] = useState(new Set<string>());
  const tiles = visibleTiles(view);
  return (
    <>
      {tiles.map(({ src, left, top }) => !failed.has(src) && (
        <Tile key={src} src={src} left={left} top={top} quiet={quiet}
          onError={() => setFailed((previous) => new Set(previous).add(src))} />
      ))}
      {tiles.some(({ src }) => failed.has(src)) && (
        <div className="osm-issue" role="status">
          지도 일부를 불러오지 못했어요
          <button onClick={() => setFailed(new Set())}>다시 시도</button>
        </div>
      )}
    </>
  );
}

function mapPins(view: View, points: MapPoints, isOpen: (place: Place) => boolean, selected?: Place) {
  const pins: { left: number; top: number; places: Place[]; point: Coordinates }[] = [];
  // 선택한 장소가 묶음의 기준점이 되도록 한다. 같은 건물의 다른 매장으로 중심을 옮기지 않는다.
  const ordered = [...points];
  if (selected) ordered.sort(([a], [b]) => Number(b === selected.id) - Number(a === selected.id));
  for (const [id, point] of ordered) {
    const place = byId(id);
    if (!place || place.visitOnHold || !isOpen(place)) continue;
    const { left, top } = screenPoint(view, point);
    if (left < 0 || top < 0 || left > viewport.width || top > viewport.height) continue;
    const group = pins.find(pin => Math.abs(pin.left - left) < 70 && Math.abs(pin.top - top) < 64);
    if (group) group.places.push(place);
    else pins.push({ left, top, places: [place], point });
  }
  return pins;
}

export function StreetMap() {
  const { placeId } = useParams();
  const { back, isOpen } = useTravel();
  const selected = placeId ? byId(placeId) : undefined;
  const blocked = !!placeId && (!selected || !isOpen(selected));
  const [points, setPoints] = useState<MapPoints>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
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
  const center = selected && !selected.visitOnHold ? points?.get(selected.id) : undefined;
  // 상세 진입 시 첫 타일부터 목적지 중심으로 요청한다. 서울 전체 지도와 GPS는 조회를 기다리지 않는다.
  return (
    <section className="osm-map" aria-label="실제 지도">
      {selected && !points && !failed ? (
        <header>
          <button aria-label="뒤로" onClick={back}><LineIcon name="chevron-right" size={20} /></button>
          <h1>{selected.name}</h1>
          <span role="status">위치 확인 중</span>
        </header>
      ) : (
        <MapView key={placeId} selected={selected} center={center} points={points} />
      )}
      {failed && (
        <div className="osm-issue" role="alert">
          장소 위치를 불러오지 못했어요
          <button onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>위치 다시 시도</button>
        </div>
      )}
    </section>
  );
}

function MapView({ selected, center, points }: { selected?: Place; center?: Coordinates; points?: MapPoints }) {
  const { back, isOpen } = useTravel();
  const { state, pathname } = useLocation();
  const navigation = useNavigationType();
  // 뒤로 가기, 앞으로 가기, 새로고침에서는 권한 요청을 재생하지 않는다.
  const [asking, setAsking] = useState(navigation === "PUSH" && state?.locate === true);
  const [fix, setFix] = useState<Fix>();
  const [nearby, setNearby] = useState<Place[]>([]);
  const { view, controls, setView, zoom } = useStreetMap(center ? project(center, 16) : seoul);

  function locate(position: Fix) {
    setFix(position);
    setAsking(false);
    // 정확도가 낮으면 오차 반경까지 볼 수 있도록 더 넓게 시작한다.
    let zoom = 17;
    while (zoom > minZoom && accuracyRadius(position, zoom) > 160) zoom--;
    setView(project(position, zoom));
  }

  const radius = fix && accuracyRadius(fix, view.zoom);
  return (
    <>
      <div
        className="osm-window"
        role="group"
        aria-label="OpenStreetMap 지도 영역"
        tabIndex={0}
        style={viewport}
        {...controls}
      >
        <Tiles view={view} />
        {points && mapPins(view, points, isOpen, selected).map(({ places, left, top, point }) => {
          const [place] = places;
          if (places.length > 1) {
            const showList = view.zoom >= 16;
            const focused = showList && place.id === selected?.id;
            return (
              <button
                key={place.id}
                className={focused ? "osm-pin osm-focus" : "osm-group"}
                style={{ left, top }}
                aria-haspopup={showList ? "dialog" : undefined}
                aria-label={places.map((p) => p.name).join(", ") + (showList ? " 목록" : " 확대")}
                onClick={() => showList ? setNearby(places) : setView(project(point, Math.min(view.zoom + 2, 16)))}
              >
                {focused ? <><PlaceVisual place={place} alt="" />{place.name} 외 {places.length - 1}곳</> : places.length + "곳"}
              </button>
            );
          }
          return (
            <Link
              key={place.id}
              className="osm-pin"
              to={href.place(place.id)}
              state={{ fromMap: pathname }}
              style={{ left, top }}
              draggable={false}
            >
              <PlaceVisual place={place} alt="" />
              {place.name}
            </Link>
          );
        })}
        {fix && (
          <div className="osm-position" role="img" aria-label="포포 · 내 위치" style={screenPoint(view, fix)}>
            {!!radius && <span style={{ width: radius * 2, height: radius * 2 }} />}
            <img src={positionIcon} alt="" />
          </div>
        )}
      </div>
      <header>
        <button aria-label="뒤로" onClick={back}><LineIcon name="chevron-right" size={20} /></button>
        <div>
          <h1>{center && !fix ? selected?.name : "실제 지도"}</h1>
          {selected && points && !center && !fix && (
            <p role="status">{selected.visitOnHold ? "영업 확인 전 방문 보류" : selected.game
              ? "공개된 위치가 없어 서울 지도를 표시해요"
              : "이 장소는 좌표가 없어 서울 지도를 표시해요"}</p>
          )}
        </div>
        {fix && <span role="status">위치 정확도 약 {Math.ceil(fix.accuracy).toLocaleString("ko-KR")}m</span>}
      </header>
      <div className="osm-actions">
        <button onClick={() => setView(center ? project(center, 16) : seoul)}>
          {center ? "장소로 돌아가기" : "서울 중심"}
        </button>
        <div>
          <button aria-label="확대" disabled={view.zoom === maxZoom} onClick={() => zoom(1)}>+</button>
          <button aria-label="축소" disabled={view.zoom === minZoom} onClick={() => zoom(-1)}>−</button>
          <button aria-label="내 위치" aria-haspopup="dialog" onClick={() => { setFix(undefined); setAsking(true); }}>
            <LineIcon name="locate-fixed" />
          </button>
        </div>
      </div>
      <footer>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
          © OpenStreetMap contributors
        </a>
        <a href="https://www.geonames.org/" target="_blank" rel="noopener">© GeoNames</a>
      </footer>
      {nearby.length > 0 && (
        <Dialog label="주변 장소" close={() => setNearby([])}>
          <div className="osm-nearby">
            <h2>주변 장소</h2>
            {nearby.filter(isOpen).map((place) => (
              <Link key={place.id} to={href.place(place.id)} state={{ fromMap: pathname }}>
                <PlaceVisual place={place} alt="" />
                {place.name}
                <LineIcon name="chevron-right" size={18} />
              </Link>
            ))}
          </div>
        </Dialog>
      )}
      {asking && <LocationPrompt close={() => setAsking(false)} locate={locate} />}
    </>
  );
}
