import { createHash } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import { releaseKey, restoreRelease } from "../netlify/media/release.mjs";

// 배포할 버전을 고정해 이전 커밋을 빌드할 때도 같은 자료를 사용한다.
const assetId = "970427782";
const digest = "6baa061cbb0c6ef377bf2b319f49123886182de8e2c6186c39ee6dc451f0c757";

async function archive() {
  const token = process.env.STATIC_RELEASE_TOKEN;
  if (!token) return readFile(".static/" + releaseKey);

  const response = await fetch("https://api.github.com/repos/seoul404-team/seoul404-static/releases/assets/" + assetId, {
    headers: {
      Accept: "application/octet-stream",
      Authorization: "Bearer " + token,
    },
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw Error("정적 자료 다운로드 실패 (HTTP " + response.status + ")");
  return Buffer.from(await response.arrayBuffer());
}

const data = await archive();
if (createHash("sha256").update(data).digest("hex") !== digest) {
  throw Error("정적 배포 자료의 SHA-256이 일치하지 않습니다.");
}
await restoreRelease(data);
await import("./build-static.mjs");
// Workers의 SPA 처리와 Netlify의 전체 경로 rewrite가 겹치지 않도록 한다.
if (!process.argv.includes("--pages")) await unlink("dist-static/_redirects");
