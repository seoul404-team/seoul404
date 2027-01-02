import { paintBuildings, type BuildingRequest } from "./buildingPainter";

type Draw = (canvas: HTMLCanvasElement) => void;
type Result = (draw: Draw, done: boolean) => void;

let worker: Worker | null | undefined;
let serial = 0;
const jobs = new Map<number, { request: BuildingRequest; result: Result }>();

// 건물을 칠하는 동안에도 손가락을 따라 지도가 움직이도록 화면과 따로 그린다.
function createWorker() {
  const renderer = new Worker(new URL("./buildings.worker.ts", import.meta.url), { type: "module" });
  renderer.onmessage = ({ data }: MessageEvent<{ id: number; image: ImageBitmap; done: boolean }>) => {
    const { id, image, done } = data;
    jobs.get(id)?.result(canvas => {
      canvas.width = image.width;
      canvas.height = image.height;
      const bitmap = canvas.getContext("bitmaprenderer");
      if (bitmap) bitmap.transferFromImageBitmap(image);
      else canvas.getContext("2d")?.drawImage(image, 0, 0);
    }, done);
    image.close();
    if (done) jobs.delete(id);
  };
  renderer.onerror = event => {
    event.preventDefault();
    renderer.terminate();
    worker = null;
    const waiting = [...jobs.values()];
    jobs.clear();
    for (const { request, result } of waiting) renderBuildings(request, result);
  };
  return renderer;
}

function getWorker() {
  if (worker === undefined) {
    try {
      worker = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" ? createWorker() : null;
    } catch {
      worker = null;
    }
  }
  return worker;
}

// 그림이 준비될 때마다 result를 부른다. 타일을 더 받아야 하면 먼저 그린 것과 다 받은 뒤의 것으로 두 번 부른다.
export function renderBuildings(request: BuildingRequest, result: Result) {
  const id = ++serial;
  let cancelled = false;
  const renderer = getWorker();
  if (renderer) {
    jobs.set(id, { request, result });
    renderer.postMessage({ id, request });
  } else {
    let missing: Promise<unknown> | undefined;
    result(canvas => { missing = paintBuildings(canvas, request); }, false);
    Promise.resolve(missing).then(() => {
      if (!cancelled) result(canvas => { if (missing) paintBuildings(canvas, request); }, true);
    });
  }
  return () => {
    cancelled = true;
    jobs.delete(id);
  };
}
