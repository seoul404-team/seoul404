import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { places, useTravel, type Place } from "../../places";
import { districtView, useDiscoveryPoints } from "../data/discoveryPoints";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useMapSize } from "../hooks/useMapSize";
import { discoveryPins } from "../model/discoveryPins";
import { mapCamera } from "../model/mapCamera";
import { move, project } from "../model/streetMap";
import { BuildingLayer } from "./BuildingLayer";
import { DiscoveryPin } from "./DiscoveryPins";
import { Tiles } from "./Tiles";
import styles from "./PlaceMap.module.scss";

const fallback = { width: 430, height: 466 };
// 동네 색과 주변 명소가 함께 보이는 배율.
const zoom = 14;
// 지도 전체 화면의 검색창 자리(핀 177px, 이름 160px)를 비워 두지 않고 위쪽까지 쓴다.
const headerOffset = -140;

// 장소 상세 위쪽에 놓는 움직이지 않는 지도. 주변 핀을 누르면 그 장소로 바뀐다. overlap은 본문이 지도를 덮는 높이다.
export function PlaceMap({ place, overlap = 0 }: { place: Place; overlap?: number }) {
  const { tr } = useDiscoveryCopy();
  const { ref, size } = useMapSize(fallback);
  const { saved, locked, isOpen, groupFor } = useTravel();
  const points = useDiscoveryPoints();
  const { state } = useLocation();
  const navigate = useNavigate();
  function choose(next: Place) {
    // 잠긴 명소는 발견 지도에서 여는 방법을 보여 주고, 닫으면 보던 상세로 돌아온다.
    if (locked(next)) return navigate(paths.discover, { state: { mapArea: next.area, area: next.area, focus: next.id, returns: true } });
    // 여러 곳을 이어서 봐도 뒤로 가기 한 번이면 상세를 열기 전 화면으로 돌아간다.
    // 보던 지도의 구도와 코스는 처음 연 장소의 것이라 넘기지 않는다.
    return navigate(href.placeDetail(next.id), { replace: true, state: { ...state, fromMapKey: undefined, course: undefined } });
  }
  const point = place.visitOnHold && !place.game ? undefined : points.get(place.id);
  const view = useMemo(() => {
    if (!point) return districtView(place.area, points, false, size);
    // 말풍선이 핀 위로 솟으므로 핀 끝을 보이는 영역의 가운데보다 조금 아래에 둔다.
    const offset = mapCamera(zoom, size).ground({ x: 0, y: 24 - overlap / 2 });
    return move(project(point, zoom), -offset.x, -offset.y, size);
  }, [place.area, point, points, size, overlap]);
  const eligible = new Set(places.filter(p => isOpen(p) || p.game).map(p => p.id));
  const arrange = () => discoveryPins(view, points, {
    eligible,
    selected: point && place, saved, locked, size, headerOffset, translate: tr,
    bottom: size.height - overlap - 24, filter: "전체",
    // 왼쪽 위의 뒤로 가기 버튼
    reserved: [{ left: 16, top: 20, width: 44, height: 44 }],
  });
  let pins = arrange();
  const [current] = pins;
  // 본문이 지도를 거의 다 덮으면 핀이 들어갈 자리가 없을 수 있다.
  if (point && current && !current.label) {
    // 이 장소의 이름은 꼭 보이도록 바로 아래 이름 자리를 막는 주변 핀을 뺀다.
    for (const pin of pins.slice(1)) {
      if (Math.abs(pin.left - current.left) < 84 && Math.abs(pin.top - current.top - 11) < 36)
        eligible.delete(pin.places[0].id);
    }
    pins = arrange();
  }
  return <div ref={ref} className={styles.map} role="group" aria-label={tr(place.name) + " · " + tr("지도 위치 정보")}>
    <div inert>
      <Tiles view={view} size={size} preview />
      <BuildingLayer view={view} size={size} />
    </div>
    {[...pins].reverse().map(({ places: [pin], left, top, label, icon, tap }) => {
      const selected = !!point && pin.id === place.id;
      return <DiscoveryPin key={pin.id} place={pin} left={left} top={top} label={label} filter="전체"
        scale={selected ? undefined : icon.width / 40} selected={selected} reveal={false} tap={tap} inactive={selected}
        locked={locked(pin)} group={!locked(pin) && saved(pin.id) ? groupFor(pin.id) : undefined} choose={() => choose(pin)} />;
    })}
    {!point && <p>{tr("표시할 수 있는 위치 정보가 없어요")}</p>}
  </div>;
}
