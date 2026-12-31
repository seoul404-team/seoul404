import { districtBoundaries } from "../data/districtBoundaries";
import { districtOutlines } from "../../../shared/assets/districts";
import { districtTones } from "../data/districtColors";
import { seoulBoundary } from "../data/seoulBoundary";
import { pitch, rotateGround } from "./mapCamera";
import { project, tileSize, type Coordinates } from "./streetMap";

export const districtZoom = 14;
export type District = keyof typeof districtTones;

function projectRing(ring: readonly (readonly [number, number])[]) {
  const points = ring.map(([lng, lat]) => project({ lng, lat }, districtZoom));
  const xs = points.map(point => point.x);
  const ys = points.map(point => point.y);
  return {
    points, rotated: points.map(({ x, y }) => rotateGround(x, y)),
    left: Math.min(...xs), right: Math.max(...xs),
    top: Math.min(...ys), bottom: Math.max(...ys),
  };
}
type Ring = ReturnType<typeof projectRing>;

export const regions = (Object.keys(districtTones) as District[]).map(id => ({
  id,
  tone: districtTones[id],
  outline: districtOutlines[id],
  rings: districtBoundaries[id].map(ring => projectRing(ring)),
}));
// 맞닿은 권역은 나중에 칠한 색이 보이므로 위에 놓인 순서로 찾는다.
const topmost = [...regions].reverse();
const seoulRing = projectRing(seoulBoundary);

// 캔버스의 evenodd 규칙과 동일하게 각 링을 통과할 때마다 안팎을 뒤집는다.
function contains(rings: Ring[], x: number, y: number) {
  let inside = false;
  for (const { points, left, right, top, bottom } of rings) {
    if (x < left || x > right || y < top || y > bottom) continue;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[i], b = points[j];
      if ((a.y > y) !== (b.y > y) && x < a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y)) {
        inside = !inside;
      }
    }
  }
  return inside;
}

export function regionsInTile(x: number, y: number, zoom: number) {
  const scale = 2 ** (zoom - districtZoom);
  return regions.filter(({ rings }) => rings.some(ring =>
    ring.right * scale >= x * tileSize - 8 && ring.left * scale <= (x + 1) * tileSize + 8 &&
    ring.bottom * scale >= y * tileSize - 8 && ring.top * scale <= (y + 1) * tileSize + 8));
}

// 넓게 볼수록 권역이 작아지므로 외곽선 한 칸도 얇게 그린다.
export function pixelWidth(zoom: number) {
  return zoom <= 12 ? 2.5 : zoom < 14 ? 3 : 4;
}

type Run = [left: number, top: number, width: number, height: number];

// 권역을 화면에 똑바로 놓이는 정사각형 칸으로 바꾼다. 지도가 돌아가 있으므로 칸은 카메라 방향의 좌표에 고정하고,
// 이웃 타일도 같은 칸을 쓴다. 결과는 타일 왼쪽 위를 원점으로 한 회전 좌표이며 가로로 이어진 칸은 하나로 묶는다.
export function districtPixels(rings: Ring[], x: number, y: number, zoom: number) {
  const width = pixelWidth(zoom);
  const height = width / Math.cos(pitch(zoom) * Math.PI / 180);
  const origin = rotateGround(x * tileSize, y * tileSize);
  const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => rotateGround((x + dx) * tileSize, (y + dy) * tileSize));
  const firstColumn = Math.floor(Math.min(...corners.map(p => p.x)) / width) - 7;
  const firstRow = Math.floor(Math.min(...corners.map(p => p.y)) / height) - 7;
  const columns = Math.ceil(Math.max(...corners.map(p => p.x)) / width) + 7 - firstColumn;
  const rows = Math.ceil(Math.max(...corners.map(p => p.y)) / height) + 7 - firstRow;
  const scale = 2 ** (zoom - districtZoom);
  let filled = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    const line = (firstRow + row + 0.5) * height / scale;
    const crossings: number[] = [];
    for (const { rotated } of rings) {
      for (let i = 0, j = rotated.length - 1; i < rotated.length; j = i++) {
        const a = rotated[i], b = rotated[j];
        if ((a.y > line) !== (b.y > line)) crossings.push(a.x + (b.x - a.x) * (line - a.y) / (b.y - a.y));
      }
    }
    crossings.sort((a, b) => a - b);
    for (let i = 0; i < crossings.length; i += 2) {
      const start = Math.max(0, Math.ceil(crossings[i] * scale / width - 0.5 - firstColumn));
      const end = Math.min(columns, Math.ceil(crossings[i + 1] * scale / width - 0.5 - firstColumn));
      if (start < end) filled.fill(1, row * columns + start, row * columns + end);
    }
  }
  // 넓게 볼 때는 좁은 길 사이의 틈을 메워 테두리가 권역 안쪽으로 파고들지 않게 한다.
  if (zoom < 14) {
    for (const value of [1, 1, 0, 0]) {
      const next = filled.slice();
      for (let row = 1; row < rows - 1; row++) for (let column = 1; column < columns - 1; column++) {
        const i = row * columns + column;
        if ([-1, 0, 1].some(dy => [-1, 0, 1].some(dx => filled[i + dy * columns + dx] === value))) next[i] = value;
      }
      filled = next;
    }
  }
  function runs(included: (index: number) => boolean) {
    const result: Run[] = [];
    for (let row = 6; row < rows - 6; row++) {
      for (let column = 6; column < columns - 6; column++) {
        const start = column;
        while (column < columns - 6 && included(row * columns + column)) column++;
        if (column > start) {
          result.push([(firstColumn + start) * width - origin.x, (firstRow + row) * height - origin.y, (column - start) * width, height]);
        }
      }
    }
    return result;
  }
  return {
    area: runs(i => !!filled[i]),
    outline: runs(i => !!filled[i] && !(filled[i - 1] && filled[i + 1] && filled[i - columns] && filled[i + columns])),
    covered: filled.every(Boolean),
  };
}

export function districtAt(x: number, y: number) {
  return topmost.find(region => contains(region.rings, x, y))?.id;
}

export function inSeoul(point: Coordinates) {
  const { x, y } = project(point, districtZoom);
  return contains([seoulRing], x, y);
}
