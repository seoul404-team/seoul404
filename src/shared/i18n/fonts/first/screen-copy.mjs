// The font generator reads the same localized values as the UI.
import { globSync, readFileSync } from "node:fs";
import ts from "typescript";
import { runnerImport } from "vite";

const root = new URL("../../../../../", import.meta.url);
const readModule = async (name) =>
  (await runnerImport(new URL(name, root).pathname, { configFile: false })).module;
const { welcomeCopy, languages } = await readModule("src/features/onboarding/model/copy.ts");

const sets = () => new Map(languages.map(language => [language, new Set()]));
const sections = { shared: sets(), travel: sets(), profile: sets(), activity: sets() };
const primary = sets();
const mixed = new Set();
let mixedSource = false;
let section = sections.shared;
let primaryScreen = false;
function collect(language, value, isPrimary = primaryScreen) {
  if (typeof value === "string") {
    for (const char of value) {
      section.get(language).add(char);
      if (mixedSource && language === languages[0]) mixed.add(char);
      if (isPrimary) primary.get(language).add(char);
    }
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) collect(language, item, isPrimary);
  }
}

// Literal text, JSX, translated tuples and keyed locale objects all contribute.
// Source paths, comments and identifiers do not contribute glyphs.
const placeholders = new Set();
function findPlaceholders(node) {
  if (ts.isJsxAttribute(node) && node.name.text === "placeholder") {
    const value = node.initializer;
    if (value && ts.isJsxExpression(value) && value.expression && ts.isCallExpression(value.expression)) {
      for (const arg of value.expression.arguments) if (ts.isStringLiteral(arg)) placeholders.add(arg.text);
    }
  }
  ts.forEachChild(node, findPlaceholders);
}
for (const filename of globSync("src/features/**/*.tsx", { cwd: root, exclude: ["**/*.test.*"] })) {
  findPlaceholders(ts.createSourceFile(filename, readFileSync(new URL(filename, root), "utf8"), ts.ScriptTarget.Latest));
}
function visit(node, language, isPrimary = primaryScreen) {
  if (ts.isPropertyAssignment(node)) {
    const name = node.name.text;
    isPrimary ||= placeholders.has(name) || name === "search";
    if (languages.includes(name)) language = name;
    if (name && /[ㄱ-ㅎ가-힣]/u.test(name)) collect(languages[0], name, isPrimary);
  }
  if (ts.isArrayLiteralExpression(node) && [3, 4].includes(node.elements.length) &&
      node.elements.every(ts.isStringLiteral) && !language) {
    node.elements.forEach((item, index) => collect(languages[4 - node.elements.length + index], item.text, isPrimary));
    // Some three-item arrays are Korean UI choices rather than translation tuples.
    node.elements.forEach(item => collect(languages[0], item.text.match(/[가-힣]/gu)?.join("") ?? "", isPrimary));
    return;
  }
  if (ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) {
    if (language) collect(language, node.text, isPrimary);
    else if (/[^\x00-\x7f]/u.test(node.text)) {
      collect(languages[0], node.text, isPrimary);
      if (/[ぁ-ヿ]/u.test(node.text)) collect(languages[2], node.text, isPrimary);
    }
  }
  ts.forEachChild(node, child => visit(child, language, isPrimary));
}
for (const file of globSync("src/{features,shared}/**/*.{ts,tsx,json}", {
  cwd: root, exclude: ["**/*.test.*", "**/fonts/**", "**/engine/**"],
})) {
  const feature = file.match(/^src\/features\/([^/]+)/u)?.[1];
  if (feature === "places" || feature === "discover" || /i18n\/(discovery|placeInfo|placeText)\.ts$/u.test(file)) section = sections.travel;
  else if (feature === "my") section = sections.profile;
  else if (feature && !["onboarding", "progress"].includes(feature)) section = sections.activity;
  else section = sections.shared;
  primaryScreen = ["src/features/base/data/copy.ts", "src/features/progress/model/guestName.ts",
    "src/features/onboarding/model/copy.ts"].includes(file);
  mixedSource = file.endsWith("/guestName.ts") || file.endsWith("/pages/Guide.tsx");
  const source = readFileSync(new URL(file, root), "utf8");
  if (file.endsWith(".json")) {
    const locale = file.match(/\/prose\/(en|ja|zh)\.json$/u)?.[1];
    const language = ({ en: languages[1], ja: languages[2], zh: languages[3] })[locale] ?? languages[0];
    collect(language, JSON.parse(source));
  } else visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest));
}
const { countryName } = await readModule("src/features/my/data/countryNames.ts");
const { countries } = await readModule("src/features/my/data/countries.ts");
primaryScreen = false;
mixedSource = false;
section = sections.profile;
for (const language of languages) {
  const { lang } = welcomeCopy(language);
  for (const name of Object.values(countries).flat()) collect(language, countryName(name, lang));
}
const welcome = Object.fromEntries(languages.map(language => [language, welcomeCopy(language)]));
const labels = groups => languages.map(language => [...groups.get(language)].sort().join(""));
const places = JSON.parse(readFileSync(new URL("src/features/places/data/places.snapshot.json", root), "utf8"));
const { discoveryCopy } = await readModule("src/shared/i18n/discovery.ts");
const mapNames = languages.map(language => {
  const { tr } = discoveryCopy(language);
  return [...new Set(places.flatMap(place => [...tr(place.name)]))].sort().join("");
});
process.stdout.write(JSON.stringify({
  sections: Object.fromEntries(Object.entries(sections).map(([key, group]) => [key, labels(group)])),
  primary: labels(primary), mapNames, mixed: [...mixed].sort().join(""), welcome,
}));
