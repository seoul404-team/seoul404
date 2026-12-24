export type Coordinates = { lat: number; lng: number };
export type Fix = Coordinates & { accuracy: number };
export type Pixel = { x: number; y: number };
export type View = Pixel & { zoom: number };

export type MapSize = { width: number; height: number };
// 브라우저에서 지도 영역을 측정하기 전 사용하는 V8 기준 크기.
export const viewport: MapSize = { width: 430, height: 816 };
export const tileSize = 256;
export const minZoom = 10;
export const maxZoom = 19;
const limit = 85.05112878;
const radians = Math.PI / 180;
const world = (zoom: number) => tileSize * 2 ** zoom;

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

export function move(view: View, dx: number, dy: number, screen = viewport): View {
  const size = world(view.zoom);
  const half = screen.height / 2;
  return {
    x: ((view.x + dx) % size + size) % size,
    y: Math.min(size - half, Math.max(half, view.y + dy)),
    zoom: view.zoom,
  };
}

// 포인터가 가리키던 지점이 확대 후에도 같은 화면 위치에 있도록 한다.
export function zoomAt(view: View, delta: number, anchor: Pixel = { x: 0, y: 0 }, screen = viewport) {
  const zoom = Math.max(minZoom, Math.min(maxZoom, view.zoom + delta));
  const ratio = 2 ** (zoom - view.zoom);
  return move({ x: view.x * ratio, y: view.y * ratio, zoom }, anchor.x * (ratio - 1), anchor.y * (ratio - 1), screen);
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
    const pullback = Math.max(0, Math.min(lowerZoom - minZoom, Math.log2(screenWidths)));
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

export function screenPoint(view: View, point: Coordinates, size = viewport) {
  const { x, y } = project(point, view.zoom);
  const worldSize = world(view.zoom);
  const dx = x - view.x;
  return {
    left: size.width / 2 + dx - Math.round(dx / worldSize) * worldSize,
    top: size.height / 2 + y - view.y,
  };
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

export function visibleTiles(view: View, size = viewport) {
  const left = view.x - size.width / 2;
  const top = view.y - size.height / 2;
  const count = 2 ** view.zoom;
  const tiles = [];
  for (let y = Math.floor(top / tileSize); y * tileSize < top + size.height; y++) {
    if (y < 0 || y >= count) continue;
    for (let x = Math.floor(left / tileSize); x * tileSize < left + size.width; x++) {
      const column = (x + count) % count;
      tiles.push({
        src: `https://tile.openstreetmap.org/${view.zoom}/${column}/${y}.png`,
        left: x * tileSize - left,
        top: y * tileSize - top,
      });
    }
  }
  return tiles;
}
