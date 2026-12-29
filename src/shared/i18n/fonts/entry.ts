import type { fontFiles, fontScope, FontScope } from "./plan";

// This hint starts the likely first stylesheet alongside the JS bundle.
// The router still determines the actual destination and canonical language.
export function preloadEntryFonts(files: Record<string, string>, scopes: Record<string, FontScope>,
  locales: Record<string, string>, storageKey: string, scopeOf: typeof fontScope, plan: typeof fontFiles) {
  if (typeof document.fonts?.forEach !== "function") return;
  let pathname = location.pathname.replace(/\/+$/, "").toLowerCase();
  let language = "ko";
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (!pathname) pathname = stored?.onboarded ? "/discover" : "/onboarding";
    if (navigation?.type === "reload" && navigation.serverTiming?.some(metric => metric.name === "seoul404-hard-reload")) {
      pathname = "/onboarding";
    } else if (!stored?.onboarded && navigation?.type === "navigate") pathname = "/onboarding";
    if (navigation?.type !== "reload") language = locales[stored?.language] ?? "ko";
  } catch { return; }
  const scope = scopeOf(pathname, scopes);
  for (const name of plan(language, scope)) {
    if (!files[name]) continue;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "style";
    link.href = files[name];
    link.dataset.entryFont = "";
    document.head.append(link);
  }
}
