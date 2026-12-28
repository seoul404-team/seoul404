import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { tileSize } from "./streetMap";

const grass = new Set(["park", "grass", "garden", "grassland", "meadow", "recreation_ground", "golf_course", "allotments"]);
const trees = new Set(["forest", "wood", "scrub", "heath"]);
const mainRoads = new Set(["motorway", "trunk", "primary", "secondary"]);
const streets = new Set(["tertiary", "residential", "unclassified", "living_street", "pedestrian"]);

// Shortbread의 도형 레이어만 선택한다. 이름, 번호, 역, 상점 등 표식 레이어는 읽지 않는다.
function surface(layer: string, kind: string) {
  if (layer === "water_polygons" || layer === "ocean") return "water";
  if (layer === "water_lines") return kind === "river" || kind === "stream" ? "stream" : null;
  if (layer === "land") {
    if (trees.has(kind)) return "trees";
    if (grass.has(kind)) return "grass";
  }
  if (layer === "streets") {
    if (mainRoads.has(kind)) return "main";
    if (streets.has(kind)) return "street";
    if (kind === "service" || kind === "footway" || kind === "path") return "path";
  }
  return null;
}

const extent = 4096;

function decodeTile(buffer: ArrayBuffer) {
  const tile = new VectorTile(new PbfReader(new Uint8Array(buffer)));
  const paths = {
    grass: new Path2D(), trees: new Path2D(), water: new Path2D(), stream: new Path2D(),
    main: new Path2D(), street: new Path2D(), path: new Path2D(),
  };
  for (const name of ["land", "ocean", "water_polygons", "water_lines", "streets"]) {
    const layer = tile.layers[name];
    if (!layer) continue;
    const scale = extent / layer.extent;
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i);
      const key = surface(name, String(feature.properties.kind));
      if (!key || feature.properties.tunnel || feature.type === 1) continue;
      const path = paths[key];
      for (const line of feature.loadGeometry()) {
        if (line.length < 2) continue;
        path.moveTo(line[0].x * scale, line[0].y * scale);
        for (let j = 1; j < line.length; j++) path.lineTo(line[j].x * scale, line[j].y * scale);
        if (feature.type === 3) path.closePath();
      }
    }
  }
  return paths;
}

type Paths = ReturnType<typeof decodeTile>;
const cache = new Map<string, Paths>();
type Source = { promise: Promise<Paths>; controller: AbortController; users: number };
const pending = new Map<string, Source>();

// 서울 전체·권역 보기에서 쓰는 OpenFreeMap 도형만 미리 추려 둔다.
const seoulTiles = [
  [9, 435, 437, 197, 199],
  [11, 1745, 1747, 792, 794],
  [12, 3490, 3494, 1584, 1587],
];

function tileUrl(id: string) {
  const [zoom, x, y] = id.split("/").map(Number);
  const local = seoulTiles.some(([z, west, east, north, south]) =>
    zoom === z && x >= west && x <= east && y >= north && y <= south);
  return local ? "/v8/discovery/ground/" + id.replaceAll("/", "-") + ".mvt"
    : "https://vector.openstreetmap.org/shortbread_v1/" + id + ".mvt";
}

async function fetchTile(id: string, signal: AbortSignal) {
  const response = await fetch(tileUrl(id), {
    referrerPolicy: "strict-origin-when-cross-origin", signal,
  });
  if (!response.ok) throw new Error("Map tile unavailable");
  const buffer = await response.arrayBuffer();
  signal.throwIfAborted();
  const paths = decodeTile(buffer);
  cache.set(id, paths);
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  return paths;
}

// 여러 화면 타일이 같은 원본을 공유한다. 마지막 타일이 떠날 때만 요청을 취소한다.
function loadTile(id: string, signal: AbortSignal) {
  const cached = cache.get(id);
  if (cached) {
    cache.delete(id);
    cache.set(id, cached);
    return cached;
  }
  let source = pending.get(id);
  if (!source) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const promise = fetchTile(id, controller.signal).finally(() => {
      clearTimeout(timeout);
      if (pending.get(id)?.controller === controller) pending.delete(id);
    });
    source = { controller, promise, users: 0 };
    pending.set(id, source);
  }
  const entry = source;
  entry.users++;
  const release = () => {
    if (--entry.users || pending.get(id) !== entry) return;
    pending.delete(id);
    entry.controller.abort();
  };
  signal.addEventListener("abort", release, { once: true });
  return entry.promise.finally(() => signal.removeEventListener("abort", release));
}

export type TileRequest = { x: number; y: number; zoom: number; size: number };

function groundSource({ x, y, zoom }: Omit<TileRequest, "size">) {
  const sourceZoom = zoom <= 11 ? 9 : zoom === 12 ? 11 : Math.min(14, Math.max(12, zoom - 3));
  const divisions = 2 ** (zoom - sourceZoom);
  return { divisions, id: [sourceZoom, Math.floor(x / divisions), Math.floor(y / divisions)].join("/") };
}

// 첫 지도에 필요한 원본만 워커 캐시에 넣는다. 실제 캔버스는 진입 후 그린다.
export function prepareGround(tiles: Omit<TileRequest, "size">[]) {
  const ids = new Set(tiles.map(tile => groundSource(tile).id));
  for (const id of ids) {
    if (!tileUrl(id).startsWith("/")) continue;
    void Promise.resolve(loadTile(id, new AbortController().signal)).catch(() => {});
  }
}

export async function paintTile(canvas: HTMLCanvasElement | OffscreenCanvas,
  { x, y, zoom, size }: TileRequest, signal: AbortSignal, onPaint?: () => void) {
  if (signal.aborted) return;
  if (typeof Path2D === "undefined") throw new Error("Canvas paths unavailable");
  const { id, divisions } = groundSource({ x, y, zoom });
  const paths = await loadTile(id, signal);
  if (signal.aborted) return;
  // 기울어진 타일 경계에서 바탕이 비치지 않도록 각 변을 한 픽셀씩 연장한다.
  if (canvas.width !== size + 2 || canvas.height !== size + 2) canvas.width = canvas.height = size + 2;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#eeefed";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = size * divisions / extent;
  ctx.setTransform(scale, 0, 0, scale, 1 - (x % divisions) * size, 1 - (y % divisions) * size);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.fillStyle = "#d9ebd3";
  ctx.fill(paths.grass);
  ctx.fillStyle = "#cce4cc";
  ctx.fill(paths.trees);
  ctx.fillStyle = "#bddfea";
  ctx.fill(paths.water);

  const units = extent / (tileSize * divisions);
  const level = 2 ** (zoom - 15);
  const stroke = (path: Path2D, width: number, color: string) => {
    ctx.lineWidth = width * units;
    ctx.strokeStyle = color;
    ctx.stroke(path);
  };
  stroke(paths.stream, Math.max(1, 3 * level), "#bddfea");
  if (zoom >= 16) stroke(paths.path, Math.max(1, 0.75 * level), "#fafbf9");
  stroke(paths.street, Math.max(0.65, 2.2 * level), zoom < 14 ? "#f8f9f7" : "#ffffff");
  stroke(paths.main, Math.max(1.4, 4.6 * level), "#ffffff");
  onPaint?.();
}
