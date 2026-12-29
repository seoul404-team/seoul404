import "./fonts/first/core.css";
import ja from "./fonts/first/ja.css?url";
import zh from "./fonts/first/zh.css?url";

export function LocaleFonts({ lang }: { lang: string }) {
  const href = lang === "ja" ? ja : lang.startsWith("zh") ? zh : undefined;
  return href ? <link rel="stylesheet" href={href} precedence="seoul404-locale-fonts" /> : null;
}
