import { preload } from "react-dom";
import "./fonts/first/core.css";
import "./fonts/first/welcome.css";
import ja from "./fonts/first/ja.css?url";
import zh from "./fonts/first/zh.css?url";

export function LocaleFonts({ lang, prefetch = false }: { lang: string; prefetch?: boolean }) {
  const href = lang === "ja" ? ja : lang.startsWith("zh") ? zh : undefined;
  if (prefetch && href) {
    preload(href, { as: "style", fetchPriority: "low" });
    return null;
  }
  return href ? <link rel="stylesheet" href={href} precedence="seoul404-locale-fonts" /> : null;
}
