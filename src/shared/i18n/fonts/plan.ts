import { paths } from "../../navigation/paths.ts";

export type FontScope = "picker" | "room" | "map" | "profile" | "travel" | "activity" | "status" | "redirect" | "guide" | "countries";
export const entryScopes: Readonly<Record<string, FontScope>> = {
  "/": "redirect", [paths.passport]: "redirect", [paths.onboarding]: "picker", [paths.intro]: "picker", [paths.language]: "picker",
  [paths.base]: "room", [paths.customize]: "room", [paths.discover]: "map", [paths.saved]: "travel",
  [paths.nationality]: "countries",
};

// Both functions are also used in the production head, before React starts.
export function fontScope(pathname: string, entries: Readonly<Record<string, FontScope>>): FontScope {
  const path = pathname.replace(/\/+$/, "").toLowerCase();
  if (!path) return "redirect";
  if (Object.hasOwn(entries, path)) return entries[path];
  if (path.startsWith("/discover/guides/")) return "guide";
  const tab = path.split("/")[1];
  if (tab === "my") return "profile";
  if (tab === "places" || tab === "discover") return "travel";
  return "activity";
}

export function fontFiles(lang: string, scope: FontScope, tour = false): string[] {
  if (scope === "redirect") return [];
  const section = scope === "guide" ? "travel" : scope === "countries" ? "profile" : scope;
  // Games, bilingual sign examples, international names and place listings can mix scripts.
  const korean = lang === "ko" || section === "activity" || scope === "guide" ||
    scope === "countries" || (lang === "en" && section === "travel");
  if (scope === "picker") return ["welcome"];
  const locale = lang === "ja" ? "ja" : lang.startsWith("zh") ? "zh" : undefined;
  const files: string[] = korean ? ["core"] : [];
  if (locale) files.push(locale);
  if (scope === "room" || scope === "map") {
    if (locale) files.push(scope + "-" + locale);
  } else {
    for (const variant of [...(korean ? ["core"] : []), ...(locale ? [locale] : [])]) {
      files.push("shared-" + variant);
      if (scope !== "status") files.push(section + "-" + variant);
    }
  }
  if (tour && locale && scope !== "map") files.push("map-" + locale);
  return files;
}
