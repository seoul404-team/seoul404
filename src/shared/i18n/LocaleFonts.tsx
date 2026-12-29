import { use, useEffect } from "react";
import "./fonts/first/universal.css";
import { fontFiles, type FontScope } from "./fonts/plan";
import { fontDelivery } from "./fonts/stylesheets";

const modules = import.meta.glob<string>(["./fonts/first/*.css", "!./fonts/first/universal.css"], { eager: true, query: "?url", import: "default" });
function asset(name: string) {
  return modules[`./fonts/first/${name}.css`];
}

export function LocaleFonts({ lang, scope = "status", tour = false }: { lang: string; scope?: FontScope; tour?: boolean }) {
  const urls = fontFiles(lang, scope, tour).map(asset);
  const supported = typeof document.fonts?.forEach === "function";
  useEffect(() => {
    if (supported && scope === "picker" && (lang === "ja" || lang.startsWith("zh"))) {
      fontDelivery().prepare(asset(lang === "ja" ? "ja" : "zh"));
    }
    return () => window.seoulFontDelivery?.forgetFailures();
  }, [lang, scope, supported]);

  if (!supported) return urls.map(href => <link key={href} rel="stylesheet" href={href} precedence="fonts" />);
  const pending = urls.map(fontDelivery().prepare).find(sheet => !sheet.ready);
  if (pending) use(pending.pending);
  return null;
}
