export type Coordinates = { lat: number; lng: number };
export type Fix = Coordinates & { accuracy: number };
export type Pixel = { x: number; y: number };
export type View = Pixel & { zoom: number };

// 430 × 932 앱 프레임에서 하단 탭과 저작권 표시에 116px을 남긴다.
export const viewport = { width: 430, height: 816 };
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

export function move(view: View, dx: number, dy: number): View {
  const size = world(view.zoom);
  const half = viewport.height / 2;
  return {
    x: ((view.x + dx) % size + size) % size,
    y: Math.min(size - half, Math.max(half, view.y + dy)),
    zoom: view.zoom,
  };
}

// 포인터가 가리키던 지점이 확대 후에도 같은 화면 위치에 있도록 한다.
export function zoomAt(view: View, delta: number, anchor: Pixel = { x: 0, y: 0 }) {
  const zoom = Math.max(minZoom, Math.min(maxZoom, view.zoom + delta));
  const ratio = 2 ** (zoom - view.zoom);
  return move({ x: view.x * ratio, y: view.y * ratio, zoom }, anchor.x * (ratio - 1), anchor.y * (ratio - 1));
}

export function screenPoint(view: View, point: Coordinates) {
  const { x, y } = project(point, view.zoom);
  const size = world(view.zoom);
  const dx = x - view.x;
  return {
    left: viewport.width / 2 + dx - Math.round(dx / size) * size,
    top: viewport.height / 2 + y - view.y,
  };
}

export function accuracyRadius(fix: Fix, zoom: number) {
  return fix.accuracy * world(zoom) / (40075016.686 * Math.cos(fix.lat * radians));
}

export function visibleTiles(view: View) {
  const left = Math.round(view.x - viewport.width / 2);
  const top = Math.round(view.y - viewport.height / 2);
  const count = 2 ** view.zoom;
  const tiles = [];
  for (let y = Math.floor(top / tileSize); y * tileSize < top + viewport.height; y++) {
    if (y < 0 || y >= count) continue;
    for (let x = Math.floor(left / tileSize); x * tileSize < left + viewport.width; x++) {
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
