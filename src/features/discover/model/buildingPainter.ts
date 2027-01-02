import { buildingTiles, drawCity, loadBuildings } from "./buildings";
import { districtSilhouette } from "./districtOutline";
import type { MapPaintSize, View } from "./streetMap";

export type BuildingRequest = { view: View; size: MapPaintSize; ratio: number };
type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Tile = Awaited<ReturnType<typeof loadBuildings>>;

const cache = new Map<string, Tile>();
const loading = new Map<string, Promise<void>>();

function load(id: string) {
  let job = loading.get(id);
  if (!job) {
    job = loadBuildings(id).then(tile => { cache.set(id, tile); }, () => {
      // 건물 정보가 없거나 불러오지 못하면 도로 지도만 보여 준다.
    }).finally(() => loading.delete(id));
    loading.set(id, job);
  }
  return job;
}

// 화면 둘레의 여백까지 건물과 권역 외곽선을 그린다. 아직 못 받은 타일이 있으면 받은 뒤 이어서 부를 수 있게 돌려준다.
export function paintBuildings(canvas: Canvas, { view, size, ratio }: BuildingRequest) {
  const ids = buildingTiles(view, size);
  // 화면 안에 필요한 타일이 12장이 넘어도 서로를 밀어내지 않는다.
  for (const key of cache.keys()) {
    if (cache.size <= 12) break;
    if (!ids.includes(key)) cache.delete(key);
  }
  const { width, height, extraBottom = 0, margin = 0 } = size;
  const pixelWidth = Math.ceil((width + 2 * margin) * ratio);
  const pixelHeight = Math.ceil((height + extraBottom + 2 * margin) * ratio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | null;
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pixelWidth, pixelHeight);
    ctx.setTransform(ratio, 0, 0, ratio, margin * ratio, margin * ratio);
    const tiles = ids.flatMap(id => cache.get(id) ?? []);
    if (tiles.length) {
      // 바닥 타일의 외곽선은 건물에 가려지므로 땅과 건물을 함께 두른 선을 맨 위에 그린다.
      const silhouette = districtSilhouette(view, size);
      drawCity(ctx, view, size, [tiles], silhouette?.cover);
      silhouette?.draw(ctx);
    }
  }
  const missing = ids.filter(id => !cache.has(id));
  return missing.length ? Promise.all(missing.map(load)) : undefined;
}
