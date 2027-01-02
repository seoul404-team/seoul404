import { districtPixels, pixelWidth, regions, regionsInTile, type District } from "./districtGeometry";
import { mapCamera, pitch, rotateGround, unrotateGround } from "./mapCamera";
import { atTileZoom, tileSize, visibleTiles, type MapPaintSize, type View } from "./streetMap";

type Area = { region: number; runs: ReturnType<typeof districtPixels>["area"] }[];
const cache = new Map<string, Area>();

function tileArea(id: string, x: number, y: number, zoom: number) {
  let area = cache.get(id);
  if (!area) {
    area = regionsInTile(x, y, zoom).map(region => ({
      region: regions.indexOf(region) + 1, runs: districtPixels(region.rings, x, y, zoom).area,
    }));
    cache.set(id, area);
    if (cache.size > 80) cache.delete(cache.keys().next().value!);
  }
  return area;
}

// 바닥 지도와 같은 픽셀 칸에 권역의 땅과 그 위로 솟은 건물을 함께 채우고, 합친 모양의 가장자리를 그린다.
// 화면에 권역 경계가 없으면 undefined를 돌려준다.
export function districtSilhouette(view: View, size: MapPaintSize) {
  const zoom = Math.round(view.zoom);
  const scale = 2 ** (view.zoom - zoom);
  const camera = mapCamera(view.zoom, size);
  const center = atTileZoom(view, zoom);
  const origin = rotateGround(center.x, center.y);
  const width = pixelWidth(zoom);
  const height = width / Math.cos(pitch(zoom) * Math.PI / 180);

  const cx = size.width / 2, cy = size.height / 2;
  const margin = size.margin ?? 0;
  const far = camera.planeY(-cy - margin), near = camera.planeY(cy + margin + (size.extraBottom ?? 0));
  const reach = (cx + margin) * (1 - camera.depth * far) / scale;
  const firstColumn = Math.floor((origin.x - reach) / width) - 3;
  const firstRow = Math.floor((origin.y + far / scale) / height) - 3;
  const columns = Math.ceil((origin.x + reach) / width) + 3 - firstColumn;
  const rows = Math.ceil((origin.y + near / scale) / height) + 3 - firstRow;
  const owners = new Uint8Array(columns * rows);

  for (const { id, x, y } of visibleTiles(center, size, view.zoom, scale)) {
    const tile = rotateGround(x * tileSize, y * tileSize);
    for (const { region, runs } of tileArea(id, x, y, zoom)) {
      for (const [left, top, length] of runs) {
        const row = Math.round((top + tile.y) / height) - firstRow;
        if (row < 0 || row >= rows) continue;
        const start = Math.round((left + tile.x) / width) - firstColumn;
        const end = Math.min(columns, start + Math.round(length / width));
        // 겹친 권역은 바닥 지도처럼 나중에 칠한 쪽을 남긴다.
        for (let i = Math.max(0, start); i < end; i++) {
          if (owners[row * columns + i] < region) owners[row * columns + i] = region;
        }
      }
    }
  }
  if (owners.every(owner => owner === owners[0])) return;

  // 화면 좌표를 칸 좌표로 되돌린다.
  function cell(left: number, top: number) {
    const y = camera.planeY(top - cy);
    const x = (left - cx) * (1 - camera.depth * y);
    return { x: (x / scale + origin.x) / width - firstColumn, y: (y / scale + origin.y) / height - firstRow };
  }

  function fill(polygon: { x: number; y: number }[], owner: number) {
    const ys = polygon.map(p => p.y);
    const last = Math.min(rows - 1, Math.floor(Math.max(...ys)));
    for (let row = Math.max(0, Math.floor(Math.min(...ys))); row <= last; row++) {
      const line = row + 0.5;
      const crossings: number[] = [];
      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const a = polygon[i], b = polygon[j];
        if ((a.y > line) !== (b.y > line)) crossings.push(a.x + (b.x - a.x) * (line - a.y) / (b.y - a.y));
      }
      crossings.sort((a, b) => a - b);
      for (let i = 0; i + 1 < crossings.length; i += 2) {
        const start = Math.max(0, Math.ceil(crossings[i] - 0.5));
        const end = Math.min(columns, Math.ceil(crossings[i + 1] - 0.5));
        if (start < end) owners.fill(owner, row * columns + start, row * columns + end);
      }
    }
  }

  // points는 건물 바닥의 화면 좌표, lift는 지붕까지의 높이다. 뒤에 있는 건물부터 넘겨야 한다.
  function cover(points: number[], lift: number, district: District | undefined) {
    const owner = regions.findIndex(region => region.id === district) + 1;
    const base = [], roof = [];
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
      const a = cell(points[i], points[i + 1]), b = cell(points[i], points[i + 1] - lift);
      base.push(a);
      roof.push(b);
      left = Math.min(left, a.x, b.x); right = Math.max(right, a.x, b.x);
      top = Math.min(top, b.y); bottom = Math.max(bottom, a.y);
    }
    // 같은 권역 안쪽에 있는 건물은 모양을 바꾸지 않으므로 건너뛴다.
    const x0 = Math.max(0, Math.floor(left)), x1 = Math.min(columns - 1, Math.floor(right));
    const y1 = Math.min(rows - 1, Math.floor(bottom));
    let changes = false;
    for (let y = Math.max(0, Math.floor(top)); y <= y1 && !changes; y++) {
      for (let x = x0; x <= x1; x++) if (owners[y * columns + x] !== owner) { changes = true; break; }
    }
    if (!changes) return;
    fill(base, owner);
    for (let i = 0, j = base.length - 1; i < base.length; j = i++) fill([base[j], base[i], roof[i], roof[j]], owner);
    fill(roof, owner);
  }

  function draw(ctx: CanvasRenderingContext2D) {
    // 건물 사이에 한 칸만 비거나 튀어나온 곳은 주변에 맞춘다.
    const cells = owners.slice();
    for (let row = 1; row < rows - 1; row++) for (let column = 1; column < columns - 1; column++) {
      const i = row * columns + column;
      const a = owners[i - 1], b = owners[i + 1], c = owners[i - columns], d = owners[i + columns];
      const common = a === b || a === c ? a : b === c || b === d ? b : c === d ? c : a;
      if (common !== owners[i] && +(a === common) + +(b === common) + +(c === common) + +(d === common) >= 3) cells[i] = common;
    }
    const edge = (i: number, owner: number) => cells[i] === owner &&
      (cells[i - 1] !== owner || cells[i + 1] !== owner || cells[i - columns] !== owner || cells[i + columns] !== owner);
    const corner = (column: number, row: number) => {
      const ground = unrotateGround(((firstColumn + column) * width - origin.x) * scale, ((firstRow + row) * height - origin.y) * scale);
      return camera.screen(ground.x, ground.y);
    };
    regions.forEach(({ outline }, index) => {
      if (!cells.includes(index + 1)) return;
      ctx.fillStyle = outline;
      ctx.beginPath();
      for (let row = 1; row < rows - 1; row++) for (let column = 1; column < columns - 1; column++) {
        const start = column;
        while (column < columns - 1 && edge(row * columns + column, index + 1)) column++;
        if (column === start) continue;
        // 칸 사이에 틈이 비치지 않도록 조금 겹친다.
        const quad = [corner(start, row), corner(column + 0.05, row), corner(column + 0.05, row + 1.05), corner(start, row + 1.05)];
        quad.forEach((p, i) => i ? ctx.lineTo(p.left, p.top) : ctx.moveTo(p.left, p.top));
        ctx.closePath();
      }
      ctx.fill();
    });
  }
  return { cover, draw };
}
