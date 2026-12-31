import { appendFile, copyFile, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const pagesBase = "/seoul404/";

// Vite가 처리하지 않는 TS/JSX의 공개 이미지 문자열만 변환한다.
// import.meta.glob의 /public/v8 키와 CSS의 url은 그대로 둔다.
export const pagesArt = {
  name: "pages-art",
  enforce: "pre",
  transform(code, id) {
    if (!id.includes("/src/") || !/\.tsx?$/.test(id)) return;
    return code.replace(/(["'`]|url\()\/v8\//g, "$1" + pagesBase + "v8/");
  },
};

export function sizeStatus(bytes) {
  if (bytes >= 900_000_000) return "error";
  if (bytes >= 700_000_000) return "warning";
  return "ok";
}

export async function preparePages(output) {
  const manifestPath = join(output, "manifest.webmanifest");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.id = manifest.start_url = manifest.scope = pagesBase;
  for (const icon of manifest.icons) icon.src = pagesBase + icon.src.slice(1);
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  await unlink(join(output, "_headers"));
  await unlink(join(output, "_redirects"));
  // Pages의 사용자 지정 404 문서에서 원래 URL 그대로 React Router를 시작한다.
  await copyFile(join(output, "index.html"), join(output, "404.html"));

  let bytes = 0;
  for (const path of await readdir(output, { recursive: true })) {
    const entry = await stat(join(output, path));
    if (entry.isFile()) bytes += entry.size;
  }
  await checkPagesSize(bytes);
}

export async function checkPagesSize(bytes, summaryFile = process.env.GITHUB_STEP_SUMMARY) {
  const status = sizeStatus(bytes);
  const summary = "Pages " + (bytes / 1e6).toFixed(2) + " MB (" + bytes + " bytes) · 700 MB 경고 / 900 MB 배포 차단";
  console.log(summary);
  if (summaryFile) await appendFile(summaryFile, summary + "\n");
  if (status !== "ok") console.log("::" + status + "::" + summary);
  if (status === "error") throw Error("배포 용량을 줄인 뒤 다시 실행하세요.");
}
