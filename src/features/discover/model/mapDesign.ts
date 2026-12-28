import { paintTile } from "./mapGeometry";
import { atTileZoom, tileSize, visibleTiles, type View } from "./streetMap";

const ratio = Math.min(2, Math.max(1.5, globalThis.devicePixelRatio || 1));
const size = Math.round(tileSize * ratio);
export const tileBleed = tileSize / size;

let worker: Worker | null | undefined;
let serial = 0;
const jobs = new Map<number, (image?: ImageBitmap) => void>();

// 지도 드래그와 줌 애니메이션이 벡터 해석이나 렌더링을 기다리지 않도록 한다.
function createWorker() {
  const renderer = new Worker(new URL("./mapTiles.worker.ts", import.meta.url), { type: "module" });
  renderer.onmessage = ({ data }) => {
    jobs.get(data.id)?.(data.image);
    data.image?.close();
  };
  renderer.onerror = event => {
    event.preventDefault();
    renderer.terminate();
    worker = null;
    for (const finish of jobs.values()) finish();
  };
  return renderer;
}

function getRenderer() {
  if (worker === undefined) {
    try {
      worker = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" ? createWorker() : null;
    } catch {
      worker = null;
    }
  }
  return worker;
}

export function prepareMap(view: View) {
  const zoom = Math.round(view.zoom);
  const tiles = visibleTiles(atTileZoom(view, zoom));
  getRenderer()?.postMessage({ prepare: tiles.map(({ x, y }) => ({ x, y, zoom })) });
}

export async function drawMapTile(canvas: HTMLCanvasElement, x: number, y: number, zoom: number, signal: AbortSignal) {
  const request = { x, y, zoom, size };
  if (signal.aborted) return;
  const renderer = getRenderer();
  if (!renderer) return paintTile(canvas, request, signal);
  const id = ++serial;
  return new Promise<void>((resolve, reject) => {
    const cancel = () => {
      jobs.delete(id);
      renderer.postMessage({ id });
      resolve();
    };
    signal.addEventListener("abort", cancel, { once: true });
    jobs.set(id, image => {
      jobs.delete(id);
      signal.removeEventListener("abort", cancel);
      if (!worker) return resolve(paintTile(canvas, request, signal));
      if (!image) return reject(new Error("Map tile unavailable"));
      canvas.width = image.width;
      canvas.height = image.height;
      const bitmap = canvas.getContext("bitmaprenderer");
      if (bitmap) bitmap.transferFromImageBitmap(image);
      else {
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(image, 0, 0);
      }
      resolve();
    });
    renderer.postMessage({ id, request });
  });
}
