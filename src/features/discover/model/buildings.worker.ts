import { paintBuildings, type BuildingRequest } from "./buildingPainter";

// 일부 브라우저는 메인 스레드에서만 캔버스를 지원한다.
const canvas = new OffscreenCanvas(1, 1);
// 바닥 타일처럼 CPU에서 그려 화면 합성을 막지 않는다. 옵션은 첫 getContext 호출에서 정해진다.
if (!canvas.transferToImageBitmap || !canvas.getContext("2d", { willReadFrequently: true })) throw new Error("Worker canvas unavailable");

self.onmessage = async ({ data }: MessageEvent<{ id: number; request: BuildingRequest }>) => {
  const { id, request } = data;
  function send(done: boolean) {
    const image = canvas.transferToImageBitmap();
    self.postMessage({ id, image, done }, { transfer: [image] });
  }
  const missing = paintBuildings(canvas, request);
  send(!missing);
  if (!missing) return;
  await missing;
  paintBuildings(canvas, request);
  send(true);
};
