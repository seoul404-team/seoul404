import snapshot from "./places.snapshot.json";
import { languageKey, languages } from "../../../shared/i18n";

type Prose = Record<string, [reason: string, tip: string]>;
type Code = "en" | "ja" | "zh";

// 고른 언어의 파일만 받는다. 한국어 화면에서는 번역문을 내려받지 않는다.
const files: Record<Code, () => Promise<{ default: unknown }>> = {
  en: () => import("./prose/en.json"),
  ja: () => import("./prose/ja.json"),
  zh: () => import("./prose/zh.json"),
};
const originals = new Map(snapshot.map(place => [place.id, place]));
const loaded: Partial<Record<Code, Prose | "failed">> = {};
const pending: Partial<Record<Code, Promise<void>>> = {};
const listeners = new Set<() => void>();

export const proseIndex = (language: string) => languages.indexOf(languageKey(language)) - 1;
const codeOf = (language: string) => (["en", "ja", "zh"] as const)[proseIndex(language)];

export function loadProse(language: string): Promise<void> {
  const code = codeOf(language);
  if (!code || (loaded[code] && loaded[code] !== "failed")) return Promise.resolve();
  return pending[code] ??= files[code]()
    .then(file => { loaded[code] = file.default as Prose; }, () => { loaded[code] = "failed"; })
    .finally(() => {
      delete pending[code];
      listeners.forEach(listener => listener());
    });
}

export function subscribeProse(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function proseFor(language: string) {
  const code = codeOf(language);
  return code && loaded[code];
}

// 서버의 원문이 바뀌면 예전 번역 대신 바뀐 한국어를 보여 준다.
export function translateProse(prose: Prose, id: string, field: "reason" | "tip", text: string) {
  return originals.get(id)?.[field] === text ? prose[id]?.[field === "reason" ? 0 : 1] ?? text : text;
}
