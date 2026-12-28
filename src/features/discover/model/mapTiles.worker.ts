import { paintTile, prepareGround, type TileRequest } from "./mapGeometry";

// 일부 브라우저는 메인 스레드에서만 캔버스 경로를 지원한다.
const canvas = new OffscreenCanvas(1, 1);
// 타일을 GPU에서 그리면 화면 합성까지 멈추므로 워커의 CPU에서 그린다. 옵션은 첫 getContext 호출에서 정해진다.
if (typeof Path2D === "undefined" || !canvas.transferToImageBitmap || !canvas.getContext("2d", { alpha: false, willReadFrequently: true })) {
  throw new Error("Worker canvas unavailable");
}

const jobs = new Map<number, AbortController>();

self.onmessage = async ({ data }: MessageEvent<{ id: number; request?: TileRequest } | { prepare: Omit<TileRequest, "size">[] }>) => {
  if ("prepare" in data) return prepareGround(data.prepare);
  const { id, request } = data;
  if (!request) return jobs.get(id)?.abort();
  const controller = new AbortController();
  jobs.set(id, controller);
  try {
    // 그린 직후 비트맵을 넘겨 다음 요청이 같은 캔버스를 사용할 수 있게 한다.
    await paintTile(canvas, request, controller.signal, () => {
      const image = canvas.transferToImageBitmap();
      self.postMessage({ id, image }, { transfer: [image] });
    });
  } catch {
    if (!controller.signal.aborted) self.postMessage({ id });
  } finally {
    jobs.delete(id);
  }
};
