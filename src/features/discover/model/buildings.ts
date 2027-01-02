import { districtTones, outsideTone, type MapTone } from "../data/districtColors";
import { districtAt, districtZoom, type District } from "./districtGeometry";
import { mapCamera, pitch, rotateGround } from "./mapCamera";
import { atTileZoom, tileSize, visibleTiles, type MapPaintSize, type View } from "./streetMap";

// OpenFreeMap / OpenMapTiles / © OpenStreetMap 기여자. z14 건물 외곽선을 단순화한 데이터.
const sourceZoom = districtZoom;
const extent = 4096;
const unitsPerTile = extent / tileSize;
const fileRoot = import.meta.env.BASE_URL + "v8/discovery/buildings/";
const coverage = [
  [13972, 13975, 6346, 6349],
  [13970, 13972, 6344, 6346],
  [13967, 13967, 6344, 6346],
  [13973, 13975, 6345, 6346],
];

// 이 배율부터 건물을 그린다.
const buildingZoom = 14.6;

export function buildingTiles(view: View, size: MapPaintSize) {
  if (view.zoom <= buildingZoom) return [];
  const scale = 2 ** (view.zoom - sourceZoom);
  const source = atTileZoom(view, sourceZoom);
  return visibleTiles(source, size, view.zoom, scale).flatMap(({ x, y }) => {
    return coverage.some(([a, b, c, d]) => x >= a && x <= b && y >= c && y <= d)
      ? [x + "-" + y] : [];
  });
}

// 건물 외곽을 가장 잘 맞는 직사각형으로 바꾼다. ㄱ자처럼 많이 다른 모양은 그대로 둔다.
function squareUp(c: Int16Array): Int16Array {
  let area = 0, best = Infinity, box: number[] | undefined;
  for (let i = 0; i < c.length; i += 2) {
    const j = (i + 2) % c.length;
    area += c[i] * c[j + 1] - c[j] * c[i + 1];
    const l = Math.hypot(c[j] - c[i], c[j + 1] - c[i + 1]);
    if (!l) continue;
    const ux = (c[j] - c[i]) / l, uy = (c[j + 1] - c[i + 1]) / l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let k = 0; k < c.length; k += 2) {
      const a = c[k] * ux + c[k + 1] * uy, b = c[k + 1] * ux - c[k] * uy;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    if ((a1 - a0) * (b1 - b0) < best) {
      best = (a1 - a0) * (b1 - b0);
      box = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].flatMap(([a, b]) => [a * ux - b * uy, a * uy + b * ux]);
    }
  }
  if (!box || Math.abs(area) / 2 < best * 0.68) return c;
  if (area < 0) box = [6, 7, 4, 5, 2, 3, 0, 1].map(i => box![i]);
  return Int16Array.from(box, Math.round);
}

type Building = {
  x: number;
  y: number;
  span: number;
  height: number;
  corners: Int16Array;
  district: District | undefined;
  palette: MapTone;
};

export function decodeBuildings(id: string, buffer: ArrayBuffer) {
  const [column, row] = id.split("-").map(Number);
  const data = new DataView(buffer);
  const buildings: Building[] = [];
  for (let offset = 0; offset < data.byteLength;) {
    const x = column * extent + data.getInt16(offset, true);
    const y = row * extent + data.getInt16(offset + 2, true);
    const span = data.getUint16(offset + 4, true);
    const height = data.getUint8(offset + 6);
    const count = data.getUint8(offset + 7);
    offset += 8;
    if (count < 3 || offset + count * 4 > data.byteLength) throw new Error("Invalid building geometry");
    const corners = squareUp(new Int16Array(buffer, offset, count * 2));
    offset += count * 4;
    // 타일을 읽을 때 한 번만 분류해 확대·이동 중 경계 계산을 반복하지 않는다.
    const district = districtAt(x / unitsPerTile, y / unitsPerTile);
    const palette = district ? districtTones[district] : outsideTone;
    buildings.push({ x, y, span, height, corners, district, palette });
  }
  return buildings;
}

export async function loadBuildings(id: string) {
  const response = await fetch(fileRoot + id + ".bin");
  if (!response.ok) throw new Error("Missing building tile");
  return decodeBuildings(id, await response.arrayBuffer());
}

const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

export function buildingVisibility(zoom: number, width: number) {
  // 동네를 볼 때는 바탕색과 길만 남기고, 거리로 확대하면 큰 건물부터 서서히 나타난다.
  return smooth((zoom - buildingZoom) / 0.8) * smooth((width - 5) / 6);
}

// cover에는 또렷하게 보이는 건물의 바닥 좌표와 높이를 그리는 순서대로 넘긴다.
export function drawCity(ctx: CanvasRenderingContext2D, view: View, size: MapPaintSize, tiles: Building[][],
  cover?: (points: number[], lift: number, district: District | undefined) => void) {
  const camera = mapCamera(view.zoom, size);
  const scale = 2 ** (view.zoom - sourceZoom) / unitsPerTile;
  const cx = view.x / scale, cy = view.y / scale;
  const edge = size.margin ?? 0;
  const bottom = size.height + (size.extraBottom ?? 0) + edge;
  const limit = Math.hypot(size.width + edge, bottom) / scale;
  const visible: { building: Building; depth: number; opacity: number }[] = [];
  for (const tile of tiles) {
    for (const building of tile) {
      const dx = building.x - cx, dy = building.y - cy;
      if (Math.abs(dx) > limit || Math.abs(dy) > limit) continue;
      const opacity = buildingVisibility(view.zoom, building.span * scale);
      // 색 차이가 한 단계도 나지 않는 건물은 정렬하거나 그리지 않는다.
      if (opacity < 0.015) continue;
      const position = camera.screen(dx * scale, dy * scale);
      const margin = Math.max(24, building.span * scale * 2);
      if (position.left < -edge - margin || position.top < -edge - margin ||
          position.left > size.width + edge + margin || position.top > bottom + margin) continue;
      visible.push({ building, opacity, depth: rotateGround(dx, dy).y });
    }
  }
  visible.sort((a, b) => a.depth - b.depth);
  const angle = pitch(view.zoom) * Math.PI / 180;
  const meter = 2 ** view.zoom * tileSize / 31780000;
  const rise = Math.sin(angle) * meter * smooth((view.zoom - 13.25) / 2.8);
  const points: number[] = [];
  for (const { building, opacity } of visible) {
    const { corners, height, x, y } = building;
    const tileX = Math.floor(x / extent) * extent - cx;
    const tileY = Math.floor(y / extent) * extent - cy;
    const lift = Math.min(100, height * rise);
    points.length = 0;
    for (let i = 0; i < corners.length; i += 2) {
      const { left, top } = camera.screen((tileX + corners[i]) * scale, (tileY + corners[i + 1]) * scale);
      points.push(left, top);
    }
    if (opacity >= 0.35) cover?.(points, lift, building.district);
    ctx.globalAlpha = opacity;
    if (lift * opacity >= 0.04) {
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length;
        const dx = points[j] - points[i];
        if (dx >= 0) continue;
        const dy = points[j + 1] - points[i + 1];
        ctx.fillStyle = Math.abs(dy) > -dx ? building.palette.dark : building.palette.light;
        ctx.beginPath();
        ctx.moveTo(points[i], points[i + 1]);
        ctx.lineTo(points[j], points[j + 1]);
        ctx.lineTo(points[j], points[j + 1] - lift);
        ctx.lineTo(points[i], points[i + 1] - lift);
        ctx.fill();
      }
    }
    ctx.fillStyle = building.palette.roof;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1] - lift);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1] - lift);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
