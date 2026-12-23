import { useEffect, useRef, useState } from "react";
import { mapIcon, walkingPopo } from "./mapArt";
import { useTravel, type Place } from "../../places";
import { useStreetMap } from "../hooks/useStreetMap";
import { accuracyRadius, project, screenPoint, validCoordinates, viewport, type Fix } from "../model/streetMap";
import { mapPins, Tiles } from "../pages/StreetMap";
import type { MapPoints } from "../data/mapPoints";
import { DiscoveryPin } from "./DiscoveryPins";
import { Dialog } from "../../../shared/ui/Dialog";

export function meters(a: Fix, b: { lat: number; lng: number }) {
  const rad = Math.PI/180;
  return Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * rad)) * 111195;
}

export function FollowMap({ start, points, filter, selected, follow, stop, choose, onFix }: {
  start: Fix; points?: MapPoints; filter: string; selected?: Place; follow: boolean;
  stop: () => void; choose: (p: Place) => void; onFix: (fix: Fix) => void;
}) {
  const { isOpen } = useTravel();
  const [nearby, setNearby] = useState<Place[]>([]);
  const [issue, setIssue] = useState(false);
  const { view, controls, setView, zoom } = useStreetMap(project(start, 16));
  const last = useRef(view);
  const [trail, setTrail] = useState<Fix[]>([]);
  // 드래그·확대·키보드 이동으로 GPS 중심을 벗어나면 추적을 종료한다.
  useEffect(() => {
    if (follow && last.current !== view) stop();
  }, [view, follow, stop]);
  useEffect(() => {
    if (!follow) return;
    const geo = navigator.geolocation;
    let active = true;
    function failed() {
      if (active) {
        setIssue(true);
        stop();
      }
    }
    if (!geo?.watchPosition) return failed();
    function moved({ coords }: GeolocationPosition) {
      const fix = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
      if (!active || !validCoordinates(fix) || !Number.isFinite(fix.accuracy) || fix.accuracy < 0) return;
      setTrail(prev => [...prev.slice(-7), fix]);
      onFix(fix);
      last.current = project(fix, last.current.zoom);
      setView(last.current);
    }
    try {
      const watch = geo.watchPosition(moved, failed, {
        enableHighAccuracy: true, maximumAge: 0, timeout: 20000,
      });
      return () => { active = false; geo.clearWatch(watch); };
    } catch {
      failed();
    }
  }, [follow, setView, stop, onFix]);
  const size = Math.min(420, accuracyRadius(start, view.zoom)*2);
  return <>
    <div className="osm-window sm-live" role="group" tabIndex={0} aria-label="OpenStreetMap 지도 영역" style={viewport} {...controls}>
      <Tiles view={view} />
      {points && mapPins(view, points, p => isOpen(p) && (filter === "전체" || (filter === "숨은 명소" ? !!p.game : p.tags.includes(filter))), selected)
        .map(({ places, left, top, point }) => places.length > 1 ?
          <button className="sm-cluster" key={places[0].id} style={{left,top}}
            onClick={() => view.zoom < 17 ? setView(project(point, 17)) : setNearby(places)}>{places.length}곳</button>
          : <DiscoveryPin key={places[0].id} place={places[0]} left={left} top={top} filter={filter}
            selected={selected === places[0]} reveal={false} choose={() => choose(places[0])} />)}
      {follow && trail.map((p,i) => <img key={i} className="sm-track" alt="" src={mapIcon("paw")} style={{...screenPoint(view,p),opacity:(i+1)/12}} />)}
      <div className="sm-here" role="img" aria-label="포포 · 내 위치" style={screenPoint(view,start)}>
        {follow ? <><i style={{width:size,height:size}}/><img src={walkingPopo} alt="" /><b>같이 걷자냥!</b></> :
          <img src={mapIcon("ears")} alt=""/>}
      </div>
    </div>
    <aside className="sm-osm-tools">
      <button aria-label="확대" onClick={() => zoom(1)}>+</button>
      <button aria-label="축소" onClick={() => zoom(-1)}>−</button>
    </aside>
    <div className="sm-attribution">
      {follow && <span>위치 정확도 약 {Math.ceil(start.accuracy)}m </span>}
      {issue && <span role="alert">위치 추적이 중단됐어요</span>}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://www.geonames.org/" target="_blank" rel="noopener">© GeoNames</a>
    </div>
    {!!nearby.length && <Dialog label="주변 장소" close={() => setNearby([])}>
      <div className="osm-nearby">{nearby.map(p => <button key={p.id} onClick={() => { choose(p); setNearby([]); }}>{p.name}</button>)}</div>
    </Dialog>}
  </>;
}
