// node src/features/discover/fonts/subset.mjs (Node 26, pyftsubset + Brotli)
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const { discoveryCopy } = (await runnerImport("./src/shared/i18n/discovery.ts", { configFile: false })).module;
const { welcomeCopy } = (await runnerImport("./src/features/onboarding/model/copy.ts", { configFile: false })).module;
const labels = ["전체", "저장한 곳", "먹거리", "카페/바", "볼거리", "산책", "숨은 명소",
  "가고 싶은 곳을 검색해 보라냥", "강남", "열린 곳", "서울 전체"];
const symbols = "0123456789 ·/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-";
function subset(input, name, text) {
  const output = new URL(name + ".woff2", import.meta.url);
  execFileSync("pyftsubset", [
    fileURLToPath(input), "--output-file=" + fileURLToPath(output), "--flavor=woff2",
    "--no-recalc-timestamp", "--name-IDs=*", "--name-languages=*", "--text=" + text,
  ]);
}

function mapText(language) {
  const { tr } = discoveryCopy(language);
  const copy = welcomeCopy(language);
  return {
    regular: labels.map(tr).join("") + copy.tour.discover,
    medium: tr("이런 곳 어때요?") + tr("숨은 명소"),
    bold: copy.popo + copy.tabs.discover,
  };
}

const ja = mapText("日本語");
const weights = [[400, "4Regular", ja.regular], [500, "5Medium", ja.medium], [700, "7Bold", ja.bold]];
for (const [weight, name, text] of weights) {
  const input = new URL("../../../../public/v8/fonts/Paperlogy-" + name + ".ttf", import.meta.url);
  subset(input, "discover-ja-" + weight, symbols + text);
}

const zh = mapText("中文");
const source = import.meta.resolve("@fontsource-variable/noto-sans-sc/files/noto-sans-sc-chinese-simplified-wght-normal.woff2");
subset(source, "discover-zh", symbols + zh.regular + zh.medium + zh.bold);
