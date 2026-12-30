import ts from "typescript";
import { expect, it } from "vitest";
import { games } from "../data/games";
import runtime from "./runtime.js?raw";
import { stageWords } from "./words";

const sources = import.meta.glob<string>("./stages/*.js", { query: "?raw", import: "default", eager: true });
const korean = /[가-힣]/;

// 화면에 나오지 않는 이름표(포포 색, 챕터별 배경음악, 그림 이름)는 세지 않는다.
const hidden = new Set(["POPO_C", "CH", "SONG", "TH"]);
function phrases(source: string) {
  const found = new Set<string>();
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && hidden.has(node.name.getText())) return;
    if (ts.isPropertyAssignment(node) && node.name.getText() === "title") return;
    if (ts.isStringLiteralLike(node) && korean.test(node.text)) {
      if (node.parent && ts.isBinaryExpression(node.parent) && node.parent.operatorToken.kind === ts.SyntaxKind.BarBarToken &&
        node.text === "남산") return;
      found.add(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile("game.js", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS));
  return [...found];
}

it("게임과 튜토리얼에 나오는 한국어는 모두 번역표에 있다", () => {
  const units = ["점", "m", "칸", "권"];
  for (const { code } of games) {
    const keys = Object.keys(stageWords(code, 1));
    const known = (text: string) => units.includes(text) || keys.some((key) => key === text ||
      (key.includes("{}") && key.includes(text.trim())));
    const missing = [...phrases(sources[`./stages/${code}.js`]), ...phrases(runtime)]
      .filter((text) => !known(text) && !text.split(" ").every(known) && !/^st\d/.test(text) && text !== " 획득!");
    expect(missing, code).toEqual([]);
  }
});

it("번역에는 한국어가 남지 않고 끼워 넣는 자리가 맞는다", () => {
  for (const { code } of games)
    for (const index of [1, 2, 3])
      for (const [key, text] of Object.entries(stageWords(code, index))) {
        // 택시에 실제로 적힌 글자는 그대로 보여 준다.
        expect(text.replace("빈차", ""), key).not.toMatch(korean);
        expect(text, key).not.toBe("");
        const slots = key.split("{}").length - 1;
        for (const [, n] of text.matchAll(/\{(\d)\}/g)) expect(Number(n), key).toBeLessThan(slots);
      }
});

it("끝없는 남산의 회차, 탈것, 남은 하트 수를 번역에도 표시한다", () => {
  for (const index of [1, 2, 3]) {
    const words = stageWords("1-1", index);
    for (const key of ["케이블카", "로켓"]) expect(words[key]).toBeTruthy();
    for (const key of ["{} · {}회차", "{} 출동!", "{} 구조! 하트 {}개 남음"]) {
      const slots = key.split("{}").length - 1;
      for (let n = 0; n < slots; n++) expect(words[key], key).toContain(`{${n}}`);
    }
  }
});
