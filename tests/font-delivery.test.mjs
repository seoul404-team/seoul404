import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { entryScopes, fontFiles, fontScope } from "../src/shared/i18n/fonts/plan";

it("번역·장소명에서 생성한 글자 목록과 커밋된 서브셋이 일치한다", () => {
  const folder = new URL("../src/shared/i18n/fonts/first/", import.meta.url);
  const copy = execFileSync(process.execPath, [new URL("screen-copy.mjs", folder).pathname]);
  const sourceHash = createHash("sha256").update(copy).digest("hex");
  const current = readFileSync(new URL("copy.sha256", folder), "utf8").trim();
  expect(sourceHash, "문구에 새 글자가 있습니다. src/shared/i18n/fonts/first/generate.py를 실행하세요.").toBe(current);
});

it("네 언어의 선택은 같은 리소스를 쓰고 기지·꾸미기 왕복에는 추가 글꼴이 없다", () => {
  for (const lang of ["ko", "en", "ja", "zh-Hans"]) {
    for (const path of ["/onboarding", "/my/language", "/MY/INTRO/"]) {
      expect(fontFiles(lang, fontScope(path, entryScopes))).toEqual(["welcome"]);
    }
    const room = fontFiles(lang, fontScope("/base", entryScopes));
    expect(fontFiles(lang, fontScope("/base/customize", entryScopes))).toEqual(room);
    expect(room.some(name => name.startsWith("travel-"))).toBe(false);
  }
});

it("선택한 언어와 기능에서 쓰는 파일만 준비한다", () => {
  const profile = fontScope("/my/emergency", entryScopes);
  expect(fontFiles("en", profile)).toEqual([]);
  expect(fontFiles("ja", profile)).toEqual(["ja", "shared-ja", "profile-ja"]);
  expect(fontFiles("en", fontScope("/my/nationality", entryScopes))).toContain("profile-core");
  expect(fontFiles("ja", fontScope("/discover/guides/metro", entryScopes))).toContain("travel-core");
  expect(fontFiles("zh-Hans", fontScope("/my/saved", entryScopes))).toContain("travel-zh");
  expect(fontFiles("ja", fontScope("/discover", entryScopes), true)).toEqual(["ja", "map-ja"]);
});
