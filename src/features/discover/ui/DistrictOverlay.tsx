import { districtBoundaries } from "../data/districtBoundaries";
import { districtColors } from "../data/districtColors";
import { project, seoul, type MapSize, type View } from "../model/streetMap";
import { mapCamera } from "../model/mapCamera";
import styles from "./DistrictOverlay.module.scss";

const referenceZoom = 15;
const streetZoom = 16;
const fillOpacityScale = 0.43;

// 경위도 변환은 한 번만 수행하고 화면으로 투영할 때만 카메라를 적용한다.
const regions = (Object.keys(districtColors) as (keyof typeof districtColors)[]).map(id => ({
  id,
  color: districtColors[id],
  rings: districtBoundaries[id].map(ring => ring.map(([lng, lat]) => project({ lng, lat }, referenceZoom))),
}));

export function DistrictOverlay({ view, size }: { view: View; size: MapSize }) {
  // 동네 안쪽으로 확대했을 때 권역색이 바탕 지도 전체를 물들이지 않게 한다.
  if (view.zoom >= streetZoom) return null;
  const visibility = Math.min(1, (streetZoom - view.zoom) / (streetZoom - seoul.zoom));
  const camera = mapCamera(view.zoom, size);
  const scale = 2 ** (view.zoom - referenceZoom);
  function path(rings: typeof regions[number]["rings"]) {
    return rings.map(ring => "M" + ring.map(({ x, y }) => {
      const { left, top } = camera.screen(x * scale - view.x, y * scale - view.y);
      return left.toFixed(2) + "," + top.toFixed(2);
    }).join("L") + "Z").join("");
  }
  return <svg className={styles.overlay} viewBox={`0 0 ${size.width} ${size.height}`} aria-hidden="true">
    <desc>서울404 탐색 권역. 국토교통부 국가공간정보포털(V-World) · 공공데이터포털 법정구역정보, KnellBalm/kr-admin-geojson 가공본 기반.</desc>
    <g fillOpacity={fillOpacityScale * visibility * (0.12 + 0.34 * visibility)} fillRule="evenodd">
      {regions.map(({ id, rings, color }) =>
        <path key={id} data-district={id} d={path(rings)} fill={color} />
      )}
    </g>
  </svg>;
}
