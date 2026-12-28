import { districtAt, districtZoom, regions } from "./districtGeometry";
import { mapCamera, pitch, rotateGround } from "./mapCamera";
import { atTileZoom, tileSize, visibleTiles, type MapSize, type View } from "./streetMap";

// OpenFreeMap / OpenMapTiles / © OpenStreetMap 기여자. z14 건물 외곽선을 단순화한 데이터.
const sourceZoom = districtZoom;
const extent = 4096;
const unitsPerTile = extent / tileSize;
const fileRoot = "/v8/discovery/buildings/";
const coverage = [
  [13972, 13975, 6346, 6349],
  [13970, 13972, 6344, 6346],
  [13967, 13967, 6344, 6346],
  [13973, 13975, 6345, 6346],
];

export function buildingTiles(view: View, size: MapSize) {
  if (buildingVisibility(view.zoom, 10) < 0.015) return [];
  const scale = 2 ** (view.zoom - sourceZoom);
  const source = atTileZoom(view, sourceZoom);
  const screen = { width: size.width / scale, height: size.height / scale };
  return visibleTiles(source, screen, view.zoom).flatMap(({ x, y }) => {
    return coverage.some(([a, b, c, d]) => x >= a && x <= b && y >= c && y <= d)
      ? [x + "-" + y] : [];
  });
}

const neutral = { roof: "#e5e9ec", dark: "#a8b3be", light: "#c3ccd4" };

function tint(base: string, color: string, weight: number) {
  const channels = [1, 3, 5].map(index => {
    const a = parseInt(base.slice(index, index + 2), 16);
    const b = parseInt(color.slice(index, index + 2), 16);
    return Math.round(a + (b - a) * weight);
  });
  return "rgb(" + channels.join(",") + ")";
}

const palettes = new Map(regions.map(({ id, color }) => [id, {
  roof: tint(neutral.roof, color, 0.24),
  dark: tint(neutral.dark, color, 0.36),
  light: tint(neutral.light, color, 0.32),
}]));

type Building = {
  x: number;
  y: number;
  span: number;
  height: number;
  corners: Int16Array;
  palette: typeof neutral;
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
    const corners = new Int16Array(buffer, offset, count * 2);
    offset += count * 4;
    // 타일을 읽을 때 한 번만 분류해 확대·이동 중 경계 계산을 반복하지 않는다.
    const district = districtAt(x / unitsPerTile, y / unitsPerTile);
    const palette = district ? palettes.get(district)! : neutral;
    buildings.push({ x, y, span, height, corners, palette });
  }
  return buildings;
}

export async function loadBuildings(id: string, signal: AbortSignal) {
  const response = await fetch(fileRoot + id + ".bin", { signal });
  if (!response.ok) throw new Error("Missing building tile");
  return decodeBuildings(id, await response.arrayBuffer());
}

const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

export function buildingVisibility(zoom: number, width: number) {
  // 센터를 확대할 때 큰 건물부터 작은 건물까지 같은 데이터에서 서서히 나타난다.
  return smooth((zoom - 13.25) / 2.9) * smooth((width - 1.75) / 7);
}

export function drawCity(ctx: CanvasRenderingContext2D, view: View, size: MapSize, tiles: Building[][]) {
  const camera = mapCamera(view.zoom, size);
  const scale = 2 ** (view.zoom - sourceZoom) / unitsPerTile;
  const cx = view.x / scale, cy = view.y / scale;
  const limit = Math.hypot(size.width, size.height) / scale;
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
      if (position.left < -margin || position.top < -margin ||
          position.left > size.width + margin || position.top > size.height + margin) continue;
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
