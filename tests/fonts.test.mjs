import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { fontFiles, fontSection, pickerPaths } from "../src/shared/fonts/plan";

const folder = new URL("../src/shared/fonts/", import.meta.url);
const css = readFileSync(new URL("fonts.css", folder), "utf8");
const faces = css.match(/@font-face \{[^}]+\}/g).map(rule => ({
  family: rule.match(/font-family: "([^"]+)"/)[1],
  weight: rule.match(/font-weight: ([^;]+)/)[1],
  file: rule.match(/files\/([^"]+)\.woff2/)[1],
  spans: [...rule.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)].map(([, from, to = from]) => [parseInt(from, 16), parseInt(to, 16)]),
  block: rule.includes("font-display: block"),
}));
const has = (family, char, weight) => faces.some(face => face.family === family && (!weight || face.weight === weight) &&
  face.spans.some(([from, to]) => from <= char.codePointAt(0) && char.codePointAt(0) <= to));

it("앱의 모든 문구를 네 언어 모두 우리 글꼴로 그린다", () => {
  const { sections } = JSON.parse(execFileSync(process.execPath, [new URL("screen-copy.mjs", folder).pathname], { maxBuffer: 1e8 }));
  const fonts = [["Pretendard", "Paperlogy", "Galmuri11"], ["Pretendard", "Paperlogy", "Galmuri11"],
    ["Paperlogy", "Noto Sans SC", "Pretendard"], ["Noto Sans SC", "Paperlogy"]];
  fonts.forEach((families, index) => {
    const copy = new Set(Object.values(sections).flatMap(labels => [...labels[index]]).filter(char => /\S/.test(char)));
    // 한국어·영어 목록에는 다른 언어 문구가 섞여 추출된다. 한자는 해당 언어에서 확인한다.
    const missing = [...copy].filter(char => (index > 1 || !/\p{Script=Han}/u.test(char)) && !families.some(family => has(family, char)));
    // 사전에만 있는 희귀 한자는 중국어 예비 원본이 담당한다.
    expect(missing.filter(char => index !== 3 || !/\p{Script=Han}/u.test(char)).join("")).toBe("");
  });
});

it("문구에 없던 한글도 네 굵기의 글꼴에 모두 들어 있다", () => {
  for (let code = 0xac00; code <= 0xd7a3; code++) {
    const char = String.fromCodePoint(code);
    if (!has("Pretendard", char) || !["400", "500", "600", "700"].every(weight => has("Paperlogy", char, weight))) {
      throw new Error(`글꼴에 없는 글자: ${char}`);
    }
  }
});

it("받는 동안 시스템 글꼴을 보여주지 않고, 가리키는 파일이 모두 있다", () => {
  expect(faces.every(face => face.block)).toBe(true);
  expect(faces.filter(face => !existsSync(new URL(`files/${face.file}.woff2`, folder)))).toEqual([]);
});

it("미리 받는 묶음은 실제로 있고 다른 언어나 화면의 묶음을 섞지 않는다", () => {
  const names = new Set(faces.map(face => face.file));
  for (const lang of ["ko", "en", "ja", "zh-Hans"]) {
    for (const path of ["/onboarding", "/discover", "/places/tower/detail", "/base", "/my/profile"]) {
      const files = fontFiles(lang, fontSection(path, pickerPaths));
      expect(files.filter(name => !names.has(name))).toEqual([]);
      expect(new Set(files).size).toBe(files.length);
      expect(files.some(name => name.includes("-ja-"))).toBe(lang === "ja");
      expect(files.some(name => name.includes("-zh-"))).toBe(lang === "zh-Hans");
    }
  }
  expect(fontSection("/MY/LANGUAGE/", pickerPaths)).toBe("shared");
  expect(fontFiles("ko", fontSection("/base", pickerPaths)).some(name => name.includes("travel"))).toBe(false);
});

it("온보딩의 첫 요청만 조정하고 MY 언어 설정의 기존 묶음은 유지한다", () => {
  const first = fontSection("/ONBOARDING/", pickerPaths);
  for (const lang of ["ko", "en"]) {
    expect(fontFiles(lang, first)).toEqual(["pretendard-shared", "paperlogy-700-shared"]);
  }
  expect(fontFiles("ja", first)).toContain("paperlogy-500-ja-shared");
  expect(fontFiles("zh-Hans", first)).toContain("noto-latin-all");
  expect(fontFiles("ja", fontSection("/my/language", pickerPaths))).not.toContain("paperlogy-500-ja-shared");
});
