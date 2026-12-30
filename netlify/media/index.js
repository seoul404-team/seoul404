import { readFile } from "node:fs/promises";
import { getStore } from "@netlify/blobs";
import { storeName, releaseKey, restoreRelease } from "./release.mjs";

// Netlify CLI의 로컬 빌드에는 호스팅 환경의 Blobs 연결 정보가 없다.
export async function onPreBuild({ constants }) {
  const data = constants.IS_LOCAL
    ? await readFile(".static/" + releaseKey)
    : await getStore({ name: storeName, consistency: "strong" }).get(releaseKey, { type: "arrayBuffer" });
  await restoreRelease(data);
}
