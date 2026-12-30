import { languageKey, languages } from "../../../shared/i18n";
import { gameCopy, units } from "../data/copy";
import { games } from "../data/games";
import frame from "./frame.html?raw";
import runtime from "./runtime.js?raw";

// Vite only fetches the selected stage and its media. A sandboxed srcdoc
// cannot read application storage and needs no cross-origin asset requests.
const stages = import.meta.glob<string>("./stages/*.js", {
  query: "?raw",
  import: "default",
});
// The full body font is the app fallback and the source for the compact game font.
const media = import.meta.glob<string>(["./media/*.{webp,woff,woff2}", "!./media/PretendardVariable.woff2"], {
  query: "?inline",
  import: "default",
});

type Settings = {
  code: string;
  language?: string;
  parentOrigin: string;
  showTutorial: boolean;
  colorIndex: number;
  sound: boolean;
  bestScore: number;
  safeTop?: number;
  hold?: boolean;
};

// 한국어는 번역표를 받지 않는다.
async function translation(code: string, language = "") {
  const key = languageKey(language);
  const index = languages.indexOf(key);
  if (index < 1) return undefined;
  const { stageWords } = await import("./words");
  const { lang, local } = gameCopy(key);
  const words: Record<string, string> = stageWords(code, index);
  for (const [unit, labels] of Object.entries(units)) words["{}" + unit] ??= "{0}" + labels[index];
  for (const game of games) if (game.code === code) words[game.name] = local(game.name);
  return { lang, words };
}

const covers = (range: string, chars: number[]) => range.split(",").some((part) => {
  const [from, to = from] = part.trim().replace(/^U\+/i, "").split("-").map((hex) => parseInt(hex, 16));
  return chars.some((char) => char >= from && char <= to);
});

// 게임 틀은 앱의 글꼴 파일을 읽을 수 없다. 앱이 이미 받아 둔 일본어·중국어 묶음 중 이 게임이 쓰는 것만 넣는다.
async function languageFonts(lang: string, text: string) {
  const chars = [...new Set(text + "0123456789")].map((char) => char.codePointAt(0)!);
  const faces = Array.from(document.styleSheets).flatMap((sheet) => {
    try {
      return Array.from(sheet.cssRules).flatMap((rule) => {
        if (!(rule instanceof CSSFontFaceRule)) return [];
        const value = (name: string) => rule.style.getPropertyValue(name).replaceAll(/["']/g, "").trim();
        const file = /url\(["']?([^"')]+)/.exec(rule.style.getPropertyValue("src"))?.[1];
        return file ? [{ family: value("font-family"), weight: value("font-weight"), range: value("unicode-range"), url: new URL(file, sheet.href ?? location.href) }] : [];
      });
    } catch {
      return []; // 다른 출처의 스타일시트는 읽을 수 없다.
    }
  });
  const weights: Record<string, string> = { 400: "100 500", 600: "600 900" };
  const paperlogy = lang === "ja" ? faces.filter(({ family, weight }) => family === "Paperlogy" && weights[weight]) : [];
  // 일본어 문장부호와 일부 한자는 페이퍼로지에 없어 Noto로 채운다.
  const rest = chars.filter((char) => !paperlogy.some(({ range }) => covers(range, [char])));
  const used = [
    ...paperlogy.filter(({ range }) => covers(range, chars)),
    ...faces.filter(({ family, range }) => family === "Noto Sans SC" && covers(range, rest)),
  ];
  const css = await Promise.all(used.map(async ({ weight, range, url }) => {
    try {
      const response = await fetch(url);
      if (!response.ok) return "";
      const file = await response.blob();
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).replace(/^data:[^;,]*/, "data:font/woff2"));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      return `@font-face{font-family:GameLang;font-weight:${weights[weight] ?? weight};src:url(${data}) format("woff2");unicode-range:${range}}`;
    } catch {
      return ""; // 글꼴 하나를 못 받아도 게임은 연다.
    }
  }));
  return css.join("");
}

export async function stageDocument({ language, ...settings }: Settings) {
  const loadStage = stages["./stages/" + settings.code + ".js"];
  if (!loadStage) throw new Error("등록되지 않은 게임입니다.");
  const [stage, translated] = await Promise.all([loadStage(), translation(settings.code, language)]);
  const fonts = translated && translated.lang !== "en"
    ? await languageFonts(translated.lang, Object.values(translated.words).join("")) : "";
  const script = runtime
    .replace("/* OPTIONS */ {}", () => JSON.stringify({ ...settings, ...translated }).replaceAll("<", "\\u003c"))
    .replace("/* STAGE */", () => stage);
  const page = frame.replace("</head>", () => (fonts && `<style>${fonts}</style>`) + "</head>")
    .replace("/* ENGINE */", () => script);
  const marker = /@media\/([\w.-]+)@/g;
  const files = new Set(Array.from(page.matchAll(marker), ([, file]) => file));
  const urls = new Map<string, string>();
  await Promise.all(
    Array.from(files, async (file) => {
      const url = await media["./media/" + file]();
      if (!url.startsWith("data:")) throw new Error("게임 리소스를 읽지 못했습니다.");
      urls.set(file, url);
    }),
  );
  return page.replace(marker, (_, file) => urls.get(file)!);
}
