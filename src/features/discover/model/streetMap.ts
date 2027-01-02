import { mapCamera } from "./mapCamera";

export type Coordinates = { lat: number; lng: number };
export type Fix = Coordinates & { accuracy: number };
export type Pixel = { x: number; y: number };
export type View = Pixel & { zoom: number };

export type MapSize = { width: number; height: number };
// 시트를 접어도 카메라 중심은 유지하고 아래쪽에 더 보이는 부분만 그린다.
// margin은 지도를 옮기는 동안 그린 그림을 다시 쓰려고 화면 바깥까지 더 그리는 폭이다.
export type MapPaintSize = MapSize & { extraBottom?: number; margin?: number };
// 브라우저에서 지도 영역을 측정하기 전 사용하는 V8 기준 크기.
export const viewport: MapSize = { width: 430, height: 816 };
export const tileSize = 256;
export const maxZoom = 19;
const limit = 85.05112878;
const radians = Math.PI / 180;
const world = (zoom: number) => tileSize * 2 ** zoom;

// 다섯 권역이 한 화면에 들어오는 배율까지만 축소한다. 작은 화면에서는 같은 범위가 보이도록 더 낮춘다.
export function minZoomFor({ width, height }: MapSize) {
  return 11.7 + Math.log2(Math.min(1, width / viewport.width, height / viewport.height));
}

export function validCoordinates({ lat, lng }: Coordinates) {
  return Number.isFinite(lat) && Math.abs(lat) <= limit && Number.isFinite(lng) && Math.abs(lng) <= 180;
}

// Web Mercator 세계 픽셀. 화면 중앙과 핀, 타일에 같은 좌표계를 쓴다.
export function project({ lat, lng }: Coordinates, zoom: number): View {
  const size = world(zoom);
  return {
    x: size * (lng + 180) / 360,
    y: size * (1 - Math.asinh(Math.tan(lat * radians)) / Math.PI) / 2,
    zoom,
  };
}

export const seoul = project({ lat: 37.5182, lng: 126.9817 }, 12);

// 서울 전체와 맞닿은 경기도까지. 기울어진 화면의 네 모서리가 이 범위를 벗어나지 않게 한다.
const bounds = { north: 37.8, south: 37.32, west: 126.62, east: 127.34 };
function keepWithin(value: number, low: number, high: number) {
  return low > high ? (low + high) / 2 : Math.min(high, Math.max(low, value));
}

export function move(view: View, dx: number, dy: number, screen = viewport): View {
  const { zoom } = view;
  const northWest = project({ lat: bounds.north, lng: bounds.west }, zoom);
  const southEast = project({ lat: bounds.south, lng: bounds.east }, zoom);
  const camera = mapCamera(zoom, screen);
  const x = screen.width / 2, y = screen.height / 2;
  const corners = [camera.ground({ x: -x, y: -y }), camera.ground({ x, y: -y }), camera.ground({ x, y }), camera.ground({ x: -x, y })];
  const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
  return {
    x: keepWithin(view.x + dx, northWest.x - Math.min(...xs), southEast.x - Math.max(...xs)),
    y: keepWithin(view.y + dy, northWest.y - Math.min(...ys), southEast.y - Math.max(...ys)),
    zoom,
  };
}

// 포인터가 가리키던 지점이 확대 후에도 같은 화면 위치에 있도록 한다.
export function zoomAt(view: View, delta: number, anchor: Pixel = { x: 0, y: 0 }, screen = viewport) {
  const zoom = Math.max(minZoomFor(screen), Math.min(maxZoom, view.zoom + delta));
  const ratio = 2 ** (zoom - view.zoom);
  const before = mapCamera(view.zoom, screen).ground(anchor);
  const after = mapCamera(zoom, screen).ground(anchor);
  return move({ x: view.x * ratio, y: view.y * ratio, zoom }, before.x * ratio - after.x, before.y * ratio - after.y, screen);
}

// 다른 타일 배율의 중심 좌표를 같은 세계 좌표계에서 보간한다.
export function interpolateMapView(from: View, to: View, t: number, widen = false, screen = viewport): View {
  const destinationScale = 2 ** (from.zoom - to.zoom);
  const width = world(from.zoom);
  const offset = to.x * destinationScale - from.x;
  const dx = offset - Math.round(offset / width) * width;
  const dy = to.y * destinationScale - from.y;
  let zoom = from.zoom + (to.zoom - from.zoom) * t;
  if (widen) {
    // 먼 장소로 이동할 때는 지나가는 동네를 볼 수 있도록 잠시 시야를 넓힌다.
    const lowerZoom = Math.min(from.zoom, to.zoom);
    const screenWidths = Math.hypot(dx, dy) * 2 ** (lowerZoom - from.zoom) / screen.width;
    const pullback = Math.max(0, Math.min(lowerZoom - minZoomFor(screen), Math.log2(screenWidths)));
    zoom -= pullback * Math.sin(Math.PI * t);
  }
  const scale = 2 ** (zoom - from.zoom);
  // 휠 확대 중에는 역배율에 맞춰 중심을 옮겨 커서 아래의 지점을 고정한다.
  // 장소로 이동하는 연출은 기존 경로를 유지한다.
  const zoomDelta = to.zoom - from.zoom;
  const progress = widen || zoomDelta === 0 ? t :
    Math.expm1(-Math.LN2 * zoomDelta * t) / Math.expm1(-Math.LN2 * zoomDelta);
  const x = (from.x + dx * progress) * scale;
  const y = (from.y + dy * progress) * scale;
  return move({ x, y, zoom }, 0, 0, screen);
}

export function screenProjection(view: View, size = viewport) {
  const camera = mapCamera(view.zoom, size);
  const worldSize = world(view.zoom);
  return (point: Coordinates) => {
    const { x, y } = project(point, view.zoom);
    const dx = x - view.x;
    return camera.screen(dx - Math.round(dx / worldSize) * worldSize, y - view.y);
  };
}

export function screenPoint(view: View, point: Coordinates, size = viewport) {
  return screenProjection(view, size)(point);
}

export function visibleMapPosition(view: View, fix: Fix | undefined, top: number, bottom: number, size = viewport) {
  if (!fix) return;
  const position = screenPoint(view, fix, size);
  const edge = 18;
  if (position.left >= edge && position.left <= size.width - edge && position.top >= top && position.top <= bottom) {
    return position;
  }
}

export function accuracyRadius(fix: Fix, zoom: number) {
  return fix.accuracy * world(zoom) / (40075016.686 * Math.cos(fix.lat * radians));
}

export function atTileZoom(view: View, zoom = Math.round(view.zoom)): View {
  const scale = 2 ** (zoom - view.zoom);
  return { zoom, x: view.x * scale, y: view.y * scale };
}

export function visibleTiles(view: View, size: MapPaintSize = viewport, cameraZoom = view.zoom, scale = 1) {
  const { width, height, extraBottom = 0, margin = 0 } = size;
  const tileView = { width: width / scale, height: height / scale };
  const left = view.x - tileView.width / 2;
  const top = view.y - tileView.height / 2;
  const camera = mapCamera(cameraZoom, tileView);
  // 기울어진 화면의 네 모서리를 지면에 역투영하고 각 타일 행에 닿는 구간만 요청한다.
  const halfWidth = tileView.width / 2 + margin / scale, halfHeight = tileView.height / 2 + margin / scale;
  const bottom = halfHeight + extraBottom / scale;
  const corners = [
    camera.ground({ x: -halfWidth, y: -halfHeight }), camera.ground({ x: halfWidth, y: -halfHeight }),
    camera.ground({ x: halfWidth, y: bottom }), camera.ground({ x: -halfWidth, y: bottom }),
  ];
  const first = Math.floor((view.y + Math.min(...corners.map(p => p.y))) / tileSize);
  const last = Math.ceil((view.y + Math.max(...corners.map(p => p.y))) / tileSize);
  const count = 2 ** view.zoom;
  const tiles = [];
  for (let y = first; y < last; y++) {
    if (y < 0 || y >= count) continue;
    const start = y * tileSize - view.y;
    const end = start + tileSize;
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < corners.length; i++) {
      const a = corners[i], b = corners[(i + 1) % corners.length];
      if (a.y >= start && a.y <= end) {
        min = Math.min(min, a.x);
        max = Math.max(max, a.x);
      }
      for (const edge of [start, end]) {
        if ((edge - a.y) * (edge - b.y) >= 0) continue;
        const x = a.x + (edge - a.y) * (b.x - a.x) / (b.y - a.y);
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
    }
    for (let x = Math.floor((view.x + min) / tileSize); x * tileSize < view.x + max; x++) {
      const column = (x + count) % count;
      tiles.push({
        id: `${view.zoom}/${column}/${y}`, x: column, y,
        left: x * tileSize - left,
        top: y * tileSize - top,
      });
    }
  }
  return tiles;
}
