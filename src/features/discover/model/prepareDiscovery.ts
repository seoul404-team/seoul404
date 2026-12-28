import { languageKey } from "../../../shared/i18n";
import { districtView, publicPoints } from "../data/discoveryPoints";
import { prepareMap } from "./mapDesign";

const fontsByLanguage = {
  한국어: ["400 14px Paperlogy", "500 14px Paperlogy"],
  English: ["400 14px Paperlogy"],
  日本語: ["400 14px Paperlogy", '400 14px "Discovery JP"', '500 14px "Discovery JP"', '700 14px "Discovery JP"'],
  中文: ["400 14px Paperlogy", '400 14px "Discovery SC"'],
};

export function prepareDiscovery(language: string) {
  if (window.placeGallery?.saveData) return;
  prepareMap(districtView("gangnam", publicPoints));
  const fonts = document.fonts;
  if (!fonts?.load) return;
  const faces = fontsByLanguage[languageKey(language)];
  void Promise.allSettled(faces.map(face => fonts.load(face, "Find")));
}
