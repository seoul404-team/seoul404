import { build } from "vite";
import { expect, it } from "vitest";
import places from "../src/features/places/data/places.snapshot.json";

it("장소 목록과 앱 화면은 작은 WOFF2를 사용하고 새 글자는 원본 폰트가 담당한다", async () => {
  const { output } = await build({
    configFile: false,
    logLevel: "silent",
    build: { write: false, rolldownOptions: { input: "src/app/styles/common.scss" } },
  });
  const fonts = output.filter((file) => /^assets\/(Paperlogy-|Galmuri11-).*\.woff2$/.test(file.fileName));
  expect(fonts).toHaveLength(7);
  const css = output.find((file) => file.fileName.endsWith(".css")).source;
  for (const font of fonts) {
    expect(font.source.length).toBeLessThan(100_000);
    expect(css).toContain(font.fileName);
  }
  const body = output.find((file) => /^assets\/PretendardVariable-.*\.woff2$/.test(file.fileName) && file.source.length < 250_000);
  expect(body).toBeDefined();
  expect(css).toContain(body.fileName);
  const faces = css.match(/@font-face\s*\{[^}]*Pretendard[^}]*\}/g);
  expect(faces).toHaveLength(2);
  expect(faces.every(face => face.includes("unicode-range"))).toBe(true);
  expect(faces.every(face => /font-display:\s*block/.test(face))).toBe(true);
  expect(css).not.toContain("[data-fonts-fallback]");
  const fallback = css.match(/@font-face\s*\{[^}]*\.ttf[^}]*\}/g);
  expect(fallback).toHaveLength(7);
  const ranges = fallback.map((face) => face.match(/unicode-range:\s*([^;}]+)/i)?.[1]);
  // Paperlogy and Galmuri have different glyph coverage in the original TTFs.
  expect(new Set(ranges).size).toBe(2);
  const extra = Array.from(ranges[0].matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi),
    ([, from, to = from]) => [parseInt(from, 16), parseInt(to, 16)]);
  const usesOriginal = (char) => extra.some(([a, b]) => a <= char.codePointAt(0) && char.codePointAt(0) <= b);
  const text = new Set("발견 기지 저장 팝업 서울행 여행 도감…" + JSON.stringify(places));
  expect([...text].filter(usesOriginal)).toEqual([]);
  expect(usesOriginal("힣")).toBe(true);
});

it("첫 화면에는 선택한 언어의 실제 글리프와 방·검색 글자가 들어 있다", async () => {
  const outputs = await Promise.all(["universal", "core"].map(name => build({
    configFile: false,
    logLevel: "silent",
    build: { write: false, rolldownOptions: { input: `src/shared/i18n/fonts/first/${name}.css` } },
  })));
  const css = outputs.map(({ output }) => output.find(file => file.fileName.endsWith(".css")).source).join("\n");
  const faces = css.match(/@font-face\s*\{[^}]+\}/g);
  const has = (face, char) => {
    const value = char.codePointAt(0);
    return [...face.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/gi)]
      .some(([, lo, hi = lo]) => parseInt(lo, 16) <= value && value <= parseInt(hi, 16));
  };
  const title = faces.filter(face => face.includes("Paperlogy UI") && /font-weight:\s*600/.test(face));
  const body = faces.filter(face => face.includes("Pretendard UI"));
  expect([...new Set("방 꾸미기 가구 소품 벽지")].every(c => title.some(face => has(face, c)))).toBe(true);
  expect([...new Set("가고 싶은 곳을 검색해 보라냥")].every(c => body.some(face => has(face, c)))).toBe(true);
  expect(body.some(face => has(face, "▸"))).toBe(false);
  expect(faces.every(face => face.includes("base64,d09GMg"))).toBe(true);
  expect(css).not.toContain("Room JP");
  expect(css).not.toContain("Room SC");
});
