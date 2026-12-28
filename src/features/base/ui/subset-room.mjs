// 기지·가구 문구 변경 시 프로젝트 루트에서 실행 (Node 26, pyftsubset + Brotli).
// node src/features/base/ui/subset-room.mjs
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const data = async name => (await runnerImport("./src/features/base/data/" + name + ".ts", { configFile: false })).module;
const { baseCopy } = await data("copy");
const { sets } = await data("studio");
const { furnitureGroups, wallGroups, floorGroups, groupLabel } = await data("catalog");
const { propGroups } = await data("cozyProps");
const { games, chapters } = await import("../../games/data/games.ts");
const ja = baseCopy("日本語");
const zh = baseCopy("中文");

function subset(source, output, text) {
  execFileSync("pyftsubset", [
    fileURLToPath(source),
    "--output-file=" + fileURLToPath(new URL(output + ".woff2", import.meta.url)),
    "--flavor=woff2", "--no-recalc-timestamp", "--name-IDs=*", "--name-languages=*",
    "--text=" + text.join(""),
  ]);
}

const paper = name => new URL("../../../../public/v8/fonts/Paperlogy-" + name + ".ttf", import.meta.url);
const base = copy => [
  ...["decorate", "count", "all", "next", "rate", "record", "remaining", "restored", "unlock", "areaDone"].map(key => copy.t(key)),
  ...games.map(game => copy.label(game.name)), ...chapters.map(copy.label),
];
const titles = copy => [...chapters.map(copy.label), ...["chat", "complete", "play", "ending", "story"].map(key => copy.t(key))];
const editor = (copy, index) => [
  ...copy.tabs, copy.save, ...["roomMode", "closet", "count", "cancel", "owned", "central"].map(key => copy.t(key)),
  ...["전체", ...furnitureGroups].map(name => groupLabel(name, index)), ...sets[2].map(copy.label),
];
const symbols = "0123456789%Ch. -·›▸★↻";
subset(paper("4Regular"), "room-ja-400", [
  symbols, ...base(ja), ...editor(ja, 2), ...ja.tips, ...sets.flat().map(ja.label),
  ...games.map(game => ja.label(game.item)), ...[...wallGroups, ...floorGroups, ...propGroups].map(name => groupLabel(name, 2)),
  ...["rotate", "takeOff", "remove", "info", "bare", "accessories", "seoulTime"].map(key => ja.t(key)),
]);
subset(paper("5Medium"), "room-ja-500", [symbols, ...titles(ja)]);
subset(paper("6SemiBold"), "room-ja-600", [symbols, ...ja.tabs, ja.t("accessories")]);
subset(paper("7Bold"), "room-ja-700", [ja.t("roomMode"), ja.t("closet")]);

// 첫 화면의 가구와 조작부에 필요한 한자만 포함한다. 숫자와 기호는 공통 글꼴을 쓴다.
const chinese = import.meta.resolve("@fontsource-variable/noto-sans-sc/files/noto-sans-sc-chinese-simplified-wght-normal.woff2");
const labels = [...base(zh), ...titles(zh), ...editor(zh, 3)];
subset(chinese, "room-zh", labels.join("").match(/\p{Script=Han}/gu));
