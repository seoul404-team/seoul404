import { expect, it, vi } from "vitest";
import { copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { checkPagesSize, pagesArt, preparePages, sizeStatus } from "../scripts/pages.mjs";

it.each([
  [699_999_999, "ok"],
  [700_000_000, "warning"],
  [899_999_999, "warning"],
  [900_000_000, "error"],
])("Pages 배포 용량 %i바이트를 판정한다", (bytes, status) => {
  expect(sizeStatus(bytes)).toBe(status);
});

it("Pages의 공개 에셋만 보정하고 glob 키와 앱 경로는 유지한다", () => {
  const input = '<img src="/v8/a.svg" />; `/v8/${name}`; "url(/v8/b.png)"; "/public/v8/*.svg"; "/discover"';
  expect(pagesArt.transform(input, "/repo/src/ui.tsx")).toBe(
    '<img src="/seoul404/v8/a.svg" />; `/seoul404/v8/${name}`; "url(/seoul404/v8/b.png)"; "/public/v8/*.svg"; "/discover"'
  );
});

it("700 MB에서 경고하고 900 MB부터 업로드 전에 실패한다", async () => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    await checkPagesSize(700_000_000, "");
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^::warning::/));
    await expect(checkPagesSize(900_000_000, "")).rejects.toThrow("배포 용량");
  } finally {
    log.mockRestore();
  }
});

it("Pages 빌드는 404 문서와 앱 아이콘 경로를 준비한다", async () => {
  const dir = await mkdtemp(join(tmpdir(), "seoul404-pages-"));
  try {
    for (const name of ["index.html", "_headers", "_redirects", "manifest.webmanifest"]) {
      await copyFile(name === "index.html" ? name : join("public", name), join(dir, name));
    }
    await preparePages(dir);
    expect(await readFile(join(dir, "404.html"), "utf8")).toBe(await readFile("index.html", "utf8"));
    const manifest = JSON.parse(await readFile(join(dir, "manifest.webmanifest"), "utf8"));
    expect(manifest).toMatchObject({ id: "/seoul404/", start_url: "/seoul404/", scope: "/seoul404/" });
    expect(manifest.icons.every(icon => icon.src.startsWith("/seoul404/icons/"))).toBe(true);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
