import { Blob as NodeBlob } from "node:buffer";
import { URL as NodeURL } from "node:url";

// fetch 응답과 Object URL이 같은 구현의 바이너리를 사용하도록 jsdom 환경을 맞춘다.
if (typeof window !== "undefined") {
  Object.defineProperty(globalThis, "Blob", { configurable: true, writable: true, value: NodeBlob });
  URL.createObjectURL = NodeURL.createObjectURL;
  URL.revokeObjectURL = NodeURL.revokeObjectURL;
}
