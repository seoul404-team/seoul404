import { districtZoom, regions } from "../model/districtGeometry";
import { seoul, type MapSize, type View } from "../model/streetMap";
import { mapCamera } from "../model/mapCamera";
import styles from "./DistrictOverlay.module.scss";

const streetZoom = 16;
const overviewOpacity = 0.1978;

export function DistrictOverlay({ view, size, fixed = false }: { view: View; size: MapSize; fixed?: boolean }) {
  if (!fixed && view.zoom >= streetZoom) return null;
  const visibility = fixed ? 1 : Math.min(1, (streetZoom - view.zoom) / (streetZoom - seoul.zoom));
  const opacity = overviewOpacity * visibility * (0.12 + 0.34 * visibility) / 0.46;
  const camera = mapCamera(view.zoom, size);
  const scale = 2 ** (view.zoom - districtZoom);
  function path(rings: typeof regions[number]["rings"]) {
    return rings.map(({ points }) => "M" + points.map(({ x, y }) => {
      const { left, top } = camera.screen(x * scale - view.x, y * scale - view.y);
      return left.toFixed(2) + "," + top.toFixed(2);
    }).join("L") + "Z").join("");
  }
  return <svg className={styles.overlay} viewBox={`0 0 ${size.width} ${size.height}`} aria-hidden="true">
    <desc>서울404 탐색 권역. 국토교통부 국가공간정보포털(V-World) · 공공데이터포털 법정구역정보, KnellBalm/kr-admin-geojson 가공본 기반.</desc>
    <g fillOpacity={opacity} fillRule="evenodd">
      {regions.map(({ id, rings, color }) =>
        <path key={id} data-district={id} d={path(rings)} fill={color} />
      )}
    </g>
  </svg>;
}
