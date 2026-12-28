// UI 문구나 장소 스냅샷 변경 후 Node 26과 pyftsubset (fonttools + brotli)으로 실행.
// node src/app/styles/fonts/subset.mjs
import { execFileSync } from "node:child_process";
import { globSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// 본문만 갱신할 때는 --body-only로 다른 글꼴과 해당 문자 범위를 유지한다.
const bodyOnly = process.argv.includes("--body-only");
const src = fileURLToPath(new URL("../../../", import.meta.url));
const points = new Set();
for (const file of globSync("**/*.{ts,tsx,js,html,scss,json}", {
  cwd: src,
  exclude: ["app/styles/fonts/**", "**/*.test.*"],
})) {
  const text = readFileSync(new URL("../../../" + file, import.meta.url), "utf8");
  for (const char of text) points.add(char.codePointAt(0));
}
// 숫자 서식, 줄임표, 줄바꿈 등 브라우저가 생성하는 문자도 포함한다.
for (let code = 0; code <= 0xa0; code++) points.add(code);
for (const char of "…−\u202f\u3000") points.add(char.codePointAt(0));
const sorted = [...points].sort((a, b) => a - b);
const hex = (n) => n.toString(16).toUpperCase();
const fonts = bodyOnly ? [] : ["Paperlogy-4Regular", "Paperlogy-5Medium", "Paperlogy-6SemiBold",
  "Paperlogy-7Bold", "Paperlogy-8ExtraBold", "Paperlogy-9Black", "Galmuri11"];
for (const name of [...fonts, "PretendardVariable"]) {
  const source = name === "PretendardVariable"
    ? "../../../features/games/engine/media/PretendardVariable.woff2"
    : "../../../../public/v8/fonts/" + name + ".ttf";
  execFileSync("pyftsubset", [
    fileURLToPath(new URL(source, import.meta.url)),
    "--output-file=" + fileURLToPath(new URL(name + ".woff2", import.meta.url)),
    "--flavor=woff2",
    "--name-IDs=*",
    "--name-languages=*",
    "--no-recalc-timestamp",
    "--unicodes=" + sorted.map(hex).join(","),
  ]);
}

// 새 장소명·사용자 입력에만 원본 폰트를 요청한다. 앱 본문과 겹치면 두 파일을 모두 받게 된다.
const ranges = [];
let start = 0;
for (const code of [...sorted, 0x110000]) {
  if (start < code) ranges.push("U+" + hex(start) + (start === code - 1 ? "" : "-" + hex(code - 1)));
  start = code + 1;
}
const extra = '// subset.mjs가 생성한 원본 폰트 사용 범위\n$extra: "' + ranges.join(",") + '";\n';
if (!bodyOnly) writeFileSync(new URL("_ranges.scss", import.meta.url), extra);
writeFileSync(new URL("_body-ranges.scss", import.meta.url), extra);
