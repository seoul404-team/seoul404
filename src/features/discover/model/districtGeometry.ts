import { districtBoundaries } from "../data/districtBoundaries";
import { districtColors } from "../data/districtColors";
import { project } from "./streetMap";

export const districtZoom = 14;
type District = keyof typeof districtColors;

function projectRing(ring: (typeof districtBoundaries)[District][number]) {
  const points = ring.map(([lng, lat]) => project({ lng, lat }, districtZoom));
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  return {
    points,
    left: Math.min(...xs), right: Math.max(...xs),
    top: Math.min(...ys), bottom: Math.max(...ys),
  };
}

export const regions = (Object.keys(districtColors) as District[]).map(id => ({
  id,
  color: districtColors[id],
  rings: districtBoundaries[id].map(projectRing),
}));

// SVG의 evenodd 규칙과 동일하게 각 링을 통과할 때마다 안팎을 뒤집는다.
export function districtAt(x: number, y: number) {
  for (const region of regions) {
    let inside = false;
    for (const { points, left, right, top, bottom } of region.rings) {
      if (x < left || x > right || y < top || y > bottom) continue;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const a = points[i], b = points[j];
        if ((a.y > y) !== (b.y > y) && x < a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y)) {
          inside = !inside;
        }
      }
    }
    if (inside) return region.id;
  }
}
