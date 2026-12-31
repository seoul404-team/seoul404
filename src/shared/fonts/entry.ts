import type { fontFiles, fontSection } from "./plan";

declare global {
  interface Window {
    prepareTabFonts?: (language: string) => void;
  }
}

// HTML의 첫 스크립트로 실행한다. 앱 코드를 기다리지 않고 글꼴을 함께 받아 첫 글자부터 우리 글꼴로 그린다.
export function preloadFonts(files: Record<string, string>, picker: string[], locales: Record<string, string>,
  storageKey: string, sectionOf: typeof fontSection, plan: typeof fontFiles, base = "/") {
  let pathname = location.pathname.slice(base.length - 1).replace(/\/+$/, "").toLowerCase();
  let language = "ko";
  // 라우터(app/router)가 정하는 첫 화면과 저장된 언어를 따른다.
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  const reload = navigation?.type === "reload";
  const hard = reload && navigation.serverTiming?.some(metric => metric.name === "seoul404-hard-reload");
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    language = locales[stored?.language] ?? "ko";
    if (hard || (!stored?.onboarded && !reload)) pathname = picker[0];
    else if (!pathname) pathname = stored?.onboarded ? "/discover" : picker[0];
  } catch {
    pathname = picker[0];
  }

  const section = sectionOf(pathname, picker);
  const first = plan(language, section);
  for (const name of first) {
    if (!files[name]) continue;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "font";
    link.type = "font/woff2";
    link.crossOrigin = "";
    link.href = files[name];
    document.head.append(link);
  }

  // 첫 화면을 다 받은 뒤 다른 탭의 글꼴도 준비해 이동할 때 글자가 늦지 않게 한다.
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) return;
  const prepare = (lang: string) => setTimeout(async () => {
    if (section === "onboarding") await document.fonts?.ready;
    const later = new Set((["travel", "activity", "profile"] as const).flatMap(section => plan(lang, section)));
    for (const name of later) {
      if (files[name] && !first.includes(name)) fetch(files[name], { priority: "low" }).catch(() => {});
    }
  }, 1500);
  if (section === "onboarding") {
    window.prepareTabFonts = lang => {
      delete window.prepareTabFonts;
      prepare(lang);
    };
  } else {
    addEventListener("load", () => prepare(language), { once: true });
  }
}
