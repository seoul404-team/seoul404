import { useState, type RefObject } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useTravel, type Place } from "../../places";
import { hiddenPinLabel } from "../data/hiddenPoints";
import type { MapPoints } from "../data/mapPoints";
import type { useDiscoveryGPS } from "../hooks/useDiscoveryGPS";
import type { useStreetMap } from "../hooks/useStreetMap";
import type { discoveryLayout } from "../model/discoveryLayout";
import { discoveryPins } from "../model/discoveryPins";
import type { CourseMapStop } from "../model/courseMap";
import { accuracyRadius, screenPoint, visibleMapPosition, type Coordinates } from "../model/streetMap";
import { Tiles } from "./Tiles";
import { BuildingLayer } from "./BuildingLayer";
import { DiscoveryPin } from "./DiscoveryPins";
import { CourseMapOverlay } from "./CourseMapOverlay";
import type { PopoHandoff } from "../model/popoHandoff";
import { LocationPopo, locationPopoScale } from "./LocationPopo";
import { useGameStore } from "../../progress";
import { mapIcon } from "./mapArt";

export function meters(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  return Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * rad)) * 111195;
}

type Props = {
  map: ReturnType<typeof useStreetMap>;
  gps: ReturnType<typeof useDiscoveryGPS>;
  looking: boolean;
  loseHeading: () => void;
  handoff: RefObject<PopoHandoff>;
  points: MapPoints;
  coursePins?: CourseMapStop[];
  filter: string;
  savedGroup?: string;
  eligible: Set<string>;
  selected?: Place;
  selectedGroup?: Place[];
  reveal: boolean;
  expanded: boolean;
  layout: ReturnType<typeof discoveryLayout>;
  sheet: number;
  blocked: boolean;
  choose: (place: Place, pinGroup?: string[]) => void;
  dismiss: () => void;
};

export function DiscoveryMap({ map, gps, looking, loseHeading, handoff, points, coursePins, filter, savedGroup, eligible, selected, selectedGroup, reveal, expanded, layout, sheet, blocked, choose, dismiss }: Props) {
  const { tr, fill } = useDiscoveryCopy();
  const { state: progress } = useGameStore();
  const { view, size, controls, panned } = map;
  const extraBottom = Math.max(0, sheet - size.height);
  const paintSize = extraBottom ? { ...size, extraBottom } : size;
  const { saved, locked, groupsFor } = useTravel();
  const { fix, origin, following, trail, issue } = gps;
  const [arrived, setArrived] = useState<typeof origin>();
  const diameter = fix ? Math.min(size.width - 10, accuracyRadius(fix, view.zoom) * 2) : 0;
  const bottom = Math.min(size.height - 12, sheet - (selected ? 24 : 54));
  const { headerOffset } = layout;
  const position = visibleMapPosition(view, fix, 174 + headerOffset, Math.min(sheet - 24, size.height - 18), size);
  const reserved = expanded && !selected ? [] : [{
    left: size.width - 60, top: sheet - 60, width: 44, height: 44,
  }];
  // 포포가 주로 머무는 왼쪽 자리.
  if (!fix) reserved.push({ left: 24, top: sheet - 52, width: 60, height: 52 });
  if (position && !selected) {
    const { left, top } = position;
    const scale = locationPopoScale(view.zoom);
    reserved.push({ left: left - 36 * scale, top: top - 64 * scale, width: 72 * scale, height: 78 * scale });
  }
  const pins = coursePins ? [] : discoveryPins(view, points, { eligible, selected, saved, bottom, filter, reserved, locked, reveal, size, headerOffset, translate: tr });
  // 그룹 하나를 보는 중이면 여러 그룹에 저장한 곳도 그 그룹의 모양으로 그린다.
  function groupOf(p: Place) {
    if (locked(p) || !saved(p.id)) return;
    const own = groupsFor(p.id);
    return own.find(g => g.id === savedGroup) ?? own[0];
  }
  // 저장한 곳, 숨은 명소, 일반 장소 순으로 위에 놓는다. 고를 때 순서가 바뀌면 커지는 움직임이 끊기므로 장소마다 순서를 고정한다.
  const layer = (p: Place) => groupOf(p) ? 2 : p.game ? 1 : 0;
  const ordered = [...pins].sort(({ places: [a] }, { places: [b] }) => layer(a) - layer(b) || (a.id < b.id ? -1 : 1));
  const name = (p: Place) => tr(locked(p) ? hiddenPinLabel : p.name);

  return <>
    <div className="osm-window sm-live" role="group" tabIndex={0} aria-label={tr("지도 영역")} inert={blocked}
      aria-description={tr("두 손가락, 두 번 누르기, 휠 또는 더하기와 빼기 키로 지도를 확대하거나 축소할 수 있어요.")}
      {...controls} onClick={event => {
        if (event.target === event.currentTarget && !panned.current) dismiss();
      }}>
      <div className="sm-tiles" style={{ bottom: -extraBottom }}>
        <Tiles view={view} size={paintSize} />
        <BuildingLayer view={view} size={paintSize} />
      </div>
      {following && trail.map((p,i) => <img key={i} className="sm-track" alt="" src={mapIcon("paw")} style={{...screenPoint(view,p,size),opacity:(i+1)/12}} />)}
      {position && <div className="sm-here" role="img" aria-label={tr("포포 · 내 위치")}
        aria-description={tr(following ? "기기 위치 추적 중" : "마지막으로 확인한 기기 위치")} style={position}>
        <LocationPopo color={progress.color} zoom={view.zoom} area={diameter} arriving={arrived !== origin} arrive={() => setArrived(origin)}
          from={{ x: 54 - position.left, y: sheet - 26 - position.top }} handoff={handoff} looking={looking} lost={loseHeading} />
      </div>}
      {coursePins && <CourseMapOverlay view={view} size={size} stops={coursePins}
        separate={size.height < 520} pinBounds={{ top: 162 + headerOffset, bottom }}
        renderPin={({ place, number, label, style, className }) => style.top >= 162 + headerOffset && style.top <= bottom &&
          style.left >= 10 && style.left <= size.width - 10 && <button key={place.id} type="button"
          className={className} style={style} aria-label={label} aria-pressed={selected?.id === place.id}
          onClick={() => choose(place)}><span>{number}</span></button>} />}
      {/* 나중에 그린 핀이 위에 놓인다. */}
      {ordered.map(({ places: cluster, left, top, label, icon, tap }) => {
        const place = cluster[0];
        const current = selected?.id === place.id;
        // 확대하거나 옮겨 겹침이 달라져도 고른 핀은 열린 목록에 맞춘다.
        const places = current && selectedGroup ? selectedGroup : cluster;
        const grouped = !reveal && places.length > 1;
        return <DiscoveryPin key={place.id} place={place} left={left} top={top} filter={filter}
          label={label} scale={current ? undefined : icon.width / 40} selected={current} reveal={reveal && current} locked={locked(place)}
          tap={tap} group={groupOf(place)}
          groupHint={grouped ? fill("{} 목록", places.map(name).join(", ")) : undefined}
          inactive={reveal && !current} choose={() => choose(place, grouped ? places.map(p => p.id) : undefined)} />;
      })}
    </div>
    {following && fix && <span className="sm-location-status">{tr("위치 정확도 약")} {Math.ceil(fix.accuracy)}m</span>}
    {issue && <span className="sm-location-status" role="alert">{tr("위치 추적이 중단되어 N서울타워로 돌아왔어요")}</span>}
  </>;
}
