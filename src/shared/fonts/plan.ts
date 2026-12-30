import { paths } from "../navigation/paths.ts";

export const fontSections = ["onboarding", "shared", "travel", "profile", "activity"] as const;
type Section = typeof fontSections[number];

// HTML의 첫 스크립트에서도 실행하므로 함수 안에서 바깥 값을 참조하지 않는다.
export function fontSection(pathname: string, picker: string[]): Section {
  const path = pathname.replace(/\/+$/, "").toLowerCase();
  if (path === picker[0]) return "onboarding";
  if (picker.includes(path)) return "shared";
  const tab = path.split("/")[1];
  if (tab === "my") return "profile";
  return tab === "discover" || tab === "places" ? "travel" : "activity";
}

// 첫 화면에서 바로 쓰는 묶음. 여기 없는 글자와 굵기는 브라우저가 화면에 나올 때 받는다.
// noto-ja는 일본어와 중국어가 함께 쓰는 문장부호다.
export function fontFiles(lang: string, section: Section): string[] {
  const onboarding = section === "onboarding";
  const areas = onboarding || section === "shared" ? ["shared"] : ["shared", section];
  if (lang.startsWith("zh")) return ["noto-latin-all", "noto-ja", ...areas.map(area => "noto-zh-" + area)];
  if (lang === "ja") {
    if (onboarding) return ["noto-ja", ...[500, 600, 700].map(weight => "paperlogy-" + weight + "-ja-shared")];
    return ["noto-ja", ...[400, 600].flatMap(weight =>
      ["paperlogy-" + weight + "-shared", ...areas.map(area => "paperlogy-" + weight + "-ja-" + area)])];
  }
  if (onboarding) return ["pretendard-shared", "paperlogy-700-shared"];
  return areas.flatMap(area => ["pretendard-" + area, "paperlogy-600-" + area])
    .concat("paperlogy-500-shared", section === "activity" ? "galmuri-shared" : "paperlogy-700-shared")
    // 장소 이름은 얇은 굵기(500)로 쓴다.
    .concat(section === "travel" ? "paperlogy-500-travel" : []);
}

export const pickerPaths = [paths.onboarding, paths.intro, paths.language].map(path => path.toLowerCase());
