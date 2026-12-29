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
  parentOrigin: string;
  showTutorial: boolean;
  colorIndex: number;
  sound: boolean;
  bestScore: number;
  safeTop?: number;
  hold?: boolean;
};

export async function stageDocument(settings: Settings) {
  const loadStage = stages["./stages/" + settings.code + ".js"];
  if (!loadStage) throw new Error("등록되지 않은 게임입니다.");
  const stage = await loadStage();
  const script = runtime
    .replace("/* OPTIONS */ {}", () => JSON.stringify(settings).replaceAll("<", "\\u003c"))
    .replace("/* STAGE */", () => stage);
  const document = frame.replace("/* ENGINE */", () => script);
  const marker = /@media\/([\w.-]+)@/g;
  const files = new Set(Array.from(document.matchAll(marker), ([, file]) => file));
  const urls = new Map<string, string>();
  await Promise.all(
    Array.from(files, async (file) => {
      const url = await media["./media/" + file]();
      if (!url.startsWith("data:")) throw new Error("게임 리소스를 읽지 못했습니다.");
      urls.set(file, url);
    }),
  );
  return document.replace(marker, (_, file) => urls.get(file)!);
}
