import { useState } from "react";
import { Dialog } from "../../../shared/ui/Dialog";
import { byId, useTravel, type Place } from "../../places";
import { hiddenPinLabel } from "../data/hiddenPoints";
import type { MapPoints } from "../data/mapPoints";
import type { useDiscoveryGPS } from "../hooks/useDiscoveryGPS";
import type { useStreetMap } from "../hooks/useStreetMap";
import { mapFade } from "../model/mapDesign";
import { discoveryPins } from "../model/discoveryPins";
import { accuracyRadius, project, screenPoint, viewport, type Coordinates } from "../model/streetMap";
import { Tiles } from "../pages/StreetMap";
import { DiscoveryPin } from "./DiscoveryPins";
import { mapIcon, walkingPopo } from "./mapArt";

export function meters(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  return Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * rad)) * 111195;
}

type Props = {
  map: ReturnType<typeof useStreetMap>;
  gps: ReturnType<typeof useDiscoveryGPS>;
  points: MapPoints;
  filter: string;
  illustrated: boolean;
  eligible: Set<string>;
  selected?: Place;
  reveal: boolean;
  expanded: boolean;
  detail: boolean;
  blocked: boolean;
  choose: (place: Place) => void;
  dismiss: () => void;
};

export function DiscoveryMap({ map, gps, points, filter, illustrated, eligible, selected, reveal, expanded, detail, blocked, choose, dismiss }: Props) {
  const { view, controls, setView, panned } = map;
  const { saved, locked } = useTravel();
  const { fix, following, trail, issue } = gps;
  const [nearby, setNearby] = useState<Place[]>([]);
  const size = fix ? Math.min(420, accuracyRadius(fix, view.zoom) * 2) : 0;
  const sheet = selected ? 596 : filter === "저장한 곳" ? 428 : expanded ? 344 : 764;
  const bottom = sheet - 54;
  const reserved = expanded && !selected ? [] : [{
    left: 370, top: selected ? 538 : filter === "저장한 곳" ? 372 : 704, width: 44, height: 44,
  }];
  if (!following) reserved.push({
    left: selected ? 39 : filter === "먹거리" ? 261 : filter === "저장한 곳" ? 110 : expanded ? 210 : 99,
    top: sheet - 45, width: 62, height: 45,
  });
  if (fix && !selected) {
    const { left, top } = screenPoint(view, fix);
    reserved.push(following ? { left: left - 36, top: top - 28, width: 190, height: 56 } :
      { left: left - 16, top: top - 16, width: 32, height: 32 });
  }
  const pins = detail ? [] : discoveryPins(view, points, { eligible, selected, saved, bottom, illustrated, filter, reserved, locked });
  const name = (p: Place) => locked(p) ? hiddenPinLabel : p.name;
  const fade = mapFade(view);
  function inspect(places: Place[]) {
    gps.stop();
    // 대표 핀만 중앙에 놓으면 확대할 때 함께 묶인 장소가 화면을 벗어난다.
    // 전체 묶음이 검색창과 시트 사이에 들어오는 배율까지만 확대한다.
    for (let zoom = Math.min(17, view.zoom + 2); zoom > view.zoom; zoom--) {
      const pixels = places.map(place => project(points.get(place.id)!, zoom));
      const xs = pixels.map(p => p.x);
      const ys = pixels.map(p => p.y);
      const left = Math.min(...xs), right = Math.max(...xs);
      const top = Math.min(...ys), low = Math.max(...ys);
      if (right - left > viewport.width - 70 || low - top > bottom - 177 - 40) continue;
      setView({ x: (left + right) / 2, y: (top + low + viewport.height - 177 - bottom) / 2, zoom });
      return;
    }
    setNearby(places);
  }

  return <>
    <div className="osm-window sm-live" role="group" tabIndex={0} aria-label="지도 영역" inert={blocked}
      aria-description="두 손가락, 두 번 누르기, 휠 또는 더하기와 빼기 키로 지도를 확대하거나 축소할 수 있어요."
      style={viewport} {...controls} onClick={event => {
        if (event.target === event.currentTarget && !panned.current) dismiss();
      }}>
      <div className="sm-tiles" style={{ maskImage: fade, WebkitMaskImage: fade }}>
        <Tiles view={view} quiet />
      </div>
      {pins.map(({ places, left, top, label }) => {
        const place = places[0];
        const current = selected?.id === place.id;
        const grouped = !current && places.length > 1;
        return <DiscoveryPin key={place.id} place={place} left={left} top={top} filter={filter}
          label={label} illustrated={illustrated} selected={current} reveal={reveal && current} locked={locked(place)}
          groupHint={grouped ? places.map(name).join(", ") + (view.zoom < 17 ? " 확대" : " 선택") : undefined}
          inactive={reveal && !current} choose={() => grouped ? inspect(places) : choose(place)} />;
      })}
      {!detail && following && trail.map((p,i) => <img key={i} className="sm-track" alt="" src={mapIcon("paw")} style={{...screenPoint(view,p),opacity:(i+1)/12}} />)}
      {!detail && fix && !selected && <div className="sm-here" role="img" aria-label="포포 · 내 위치" style={screenPoint(view,fix)}>
        {following ? <><i style={{width:size,height:size}}/><img src={walkingPopo} alt="" /><b>같이 걷자냥!</b></> :
          <img src={mapIcon("ears")} alt=""/>}
      </div>}
    </div>
    <div className="sm-attribution">
      {following && fix && <span>위치 정확도 약 {Math.ceil(fix.accuracy)}m </span>}
      {issue && <span role="alert">위치 추적이 중단되어 N서울타워로 돌아왔어요</span>}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://www.geonames.org/" target="_blank" rel="noopener">© GeoNames</a>
    </div>
    {!!nearby.length && <Dialog label="주변 장소" close={() => setNearby([])}>
      <div className="osm-nearby">{nearby.map(p => <button key={p.id} onClick={() => {
        const place = byId(p.id);
        if (place && eligible.has(place.id)) choose(place);
        setNearby([]);
      }}>{locked(p) ? p.hint : p.name}</button>)}</div>
    </Dialog>}
  </>;
}
