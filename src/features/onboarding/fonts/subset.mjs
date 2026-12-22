// 문구 변경 시에만 실행. Node 26, pyftsubset (fonttools + brotli).
// node src/features/onboarding/fonts/subset.mjs
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { languages, welcomeCopy } from "../model/copy.ts";

const copy = languages.map(welcomeCopy);
const text = (...keys) => copy.flatMap((row) => keys.map((key) => row[key])).flat().join(" ");

function subset(source, target, chars) {
  const input = new URL("../../../../public/v8/fonts/" + source + ".ttf", import.meta.url);
  const output = new URL(target + ".woff2", import.meta.url);
  execFileSync("pyftsubset", [
    fileURLToPath(input),
    "--output-file=" + fileURLToPath(output),
    "--flavor=woff2",
    "--name-IDs=*",
    "--name-languages=*",
    "--no-recalc-timestamp",
    "--text=" + chars,
  ]);
}

subset("Paperlogy-4Regular", "welcome-400", "SEOUL404 " + text("change", "transfer", "or", "from", "arrival"));
subset("Paperlogy-5Medium", "welcome-500", text("providers", "ticket"));
subset("Paperlogy-6SemiBold", "welcome-600", ["SKIP", ...languages, text("confirm")].join(" "));
subset("Paperlogy-7Bold", "welcome-700", "SKIP " + text("question", "welcome", "guest", "gift", "receive"));
subset("Galmuri11", "welcome-new", "NEW");
