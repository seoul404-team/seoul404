import { useState } from "react";
import { byId, useTravel, type Place } from "../../places";
import { hiddenPinLabel } from "../data/hiddenPoints";
import type { MapPoints } from "../data/mapPoints";
import type { useDiscoveryGPS } from "../hooks/useDiscoveryGPS";
import type { useStreetMap } from "../hooks/useStreetMap";
import { mapFade } from "../model/mapDesign";
import { discoveryPins } from "../model/discoveryPins";
import type { CourseMapStop } from "../model/courseMap";
import { accuracyRadius, screenPoint, seoul, tileSize, viewport, visibleMapPosition, type Coordinates } from "../model/streetMap";
import { Tiles } from "../pages/StreetMap";
import { DiscoveryPin } from "./DiscoveryPins";
import { CourseMapOverlay } from "./CourseMapOverlay";
import { MapLocationContext } from "./MapLocationContext";
import { MapPlaceList } from "./MapPlaceList";
import { mapIcon, walkingPopo } from "./mapArt";

export function meters(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  return Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * rad)) * 111195;
}

type Props = {
  map: ReturnType<typeof useStreetMap>;
  gps: ReturnType<typeof useDiscoveryGPS>;
  points: MapPoints;
  area?: string;
  coursePins?: CourseMapStop[];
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

export function DiscoveryMap({ map, gps, points, area, coursePins, filter, illustrated, eligible, selected, reveal, expanded, detail, blocked, choose, dismiss }: Props) {
  const { view, controls, panned, panTo } = map;
  const { saved, locked } = useTravel();
  const { fix, following, trail, issue } = gps;
  const [list, setList] = useState<{ filter: string; places: Place[] }>();
  const nearby = list?.filter === filter ? list.places.filter(place => eligible.has(place.id)) : [];
  const size = fix ? Math.min(420, accuracyRadius(fix, view.zoom) * 2) : 0;
  const sheet = selected ? (locked(selected) ? 490 : 596) : filter === "저장한 곳" ? 428 : expanded ? 344 : 764;
  const bottom = sheet - 54;
  const showContext = !blocked && !reveal;
  const position = visibleMapPosition(view, fix, 174, sheet - 24);
  const reserved = expanded && !selected ? [] : [{
    left: 370, top: selected ? 538 : filter === "저장한 곳" ? 372 : 704, width: 44, height: 44,
  }];
  if (!following) reserved.push({
    left: selected ? 39 : filter === "먹거리" ? 261 : filter === "저장한 곳" ? 110 : expanded ? 210 : 99,
    top: sheet - 45, width: 62, height: 45,
  });
  if (position && !selected) {
    const { left, top } = position;
    reserved.push(following ? { left: left - 36, top: top - 28, width: 190, height: 56 } :
      { left: left - 16, top: top - 16, width: 32, height: 32 });
  }
  const pins = detail || coursePins ? [] : discoveryPins(view, points, { eligible, selected, saved, bottom, illustrated, filter, reserved, locked });
  const name = (p: Place) => locked(p) ? hiddenPinLabel : p.name;
  const fade = mapFade({ ...view, y: Math.round(view.y / tileSize) * tileSize });

  return <>
    <div className="osm-window sm-live" role="group" tabIndex={0} aria-label="지도 영역" inert={blocked}
      aria-description="두 손가락, 두 번 누르기, 휠 또는 더하기와 빼기 키로 지도를 확대하거나 축소할 수 있어요."
      style={viewport} {...controls} onClick={event => {
        if (event.target === event.currentTarget && !panned.current) dismiss();
      }}>
      <div className="sm-tiles" style={{ maskImage: fade, WebkitMaskImage: fade }}>
        <Tiles view={view} quiet />
      </div>
      {!detail && following && trail.map((p,i) => <img key={i} className="sm-track" alt="" src={mapIcon("paw")} style={{...screenPoint(view,p),opacity:(i+1)/12}} />)}
      {!detail && position && <div className="sm-here" role="img" aria-label="포포 · 내 위치"
        aria-description={following ? "기기 위치 추적 중" : "마지막으로 확인한 기기 위치"} style={position}>
        {following ? <><i style={{width:size,height:size}}/><img src={walkingPopo} alt="" /><b>같이 걷자냥!</b></> :
          <img src={mapIcon("ears")} alt=""/>}
      </div>}
      {!detail && coursePins && <CourseMapOverlay view={view} stops={coursePins}
        renderPin={({ place, number, label, style, className }) => style.top >= 162 && style.top <= bottom &&
          style.left >= 10 && style.left <= 420 && <button key={place.id} type="button"
          className={className} style={style} aria-label={label} aria-pressed={selected?.id === place.id}
          onClick={() => choose(place)}><span>{number}</span></button>} />}
      {pins.map(({ places, left, top, label }) => {
        const place = places[0];
        const current = selected?.id === place.id;
        const showList = !reveal && (places.length > 1 || !!place.game);
        return <DiscoveryPin key={place.id} place={place} left={left} top={top} filter={filter}
          label={label} illustrated={illustrated} selected={current} reveal={reveal && current} locked={locked(place)}
          count={places.length}
          groupHint={showList ? places.map(name).join(", ") + " 목록" : undefined}
          inactive={reveal && !current} choose={() => {
            if (!showList) return choose(place);
            gps.stop();
            const point = points.get(place.id);
            if (point) panTo(point, () => setList({ filter, places }));
          }} />;
      })}
    </div>
    {showContext && <div className="sm-map-context">
      <MapLocationContext area={area} overview={view.zoom <= seoul.zoom}
        location={fix ? position ? following ? "following" : "last" : "offscreen" : undefined} />
    </div>}
    {following && fix && <span className="sm-location-status">위치 정확도 약 {Math.ceil(fix.accuracy)}m</span>}
    {issue && <span className="sm-location-status" role="alert">위치 추적이 중단되어 N서울타워로 돌아왔어요</span>}
    {!blocked && !!nearby.length && <MapPlaceList places={nearby} close={() => setList(undefined)} choose={p => {
      const place = byId(p.id);
      setList(undefined);
      if (place && eligible.has(place.id)) choose(place);
    }} />}
  </>;
}
