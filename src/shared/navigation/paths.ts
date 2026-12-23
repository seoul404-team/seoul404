import { generatePath, matchPath } from "react-router";
// 여러 기능에서 참조하는 URL과 식별자만 둡니다. 화면 등록은 각 기능의 routes.tsx에서 관리합니다.
export const paths = {
  onboarding: "/onboarding",
  discover: "/discover",
  streetMap: "/discover/map",
  streetPlace: "/discover/map/:placeId",
  district: "/discover/districts/:districtId",
  districtMap: "/discover/districts/:districtId/map",
  districtPlaces: "/discover/districts/:districtId/places",
  placeMap: "/discover/places/:placeId/map",
  placeList: "/discover/places",
  course: "/discover/courses/:courseId",
  guides: "/discover/guides",
  guide: "/discover/guides/:guideId",
  place: "/places/:placeId",
  placeDetail: "/places/:placeId/detail",

  base: "/base",
  tripDates: "/base/trip-dates",
  customize: "/base/customize",
  recovery: "/base/recovery",

  exploration: "/explore",
  gameList: "/explore/games",
  tutorial: "/games/:gameId/tutorial",
  play: "/games/:gameId/play",
  result: "/runs/:runId/result",
  cards: "/runs/:runId/cards",
  chapterClear: "/chapters/:chapterId/clear",
  comic: "/chapters/:chapterId/comic",

  collection: "/collection",
  search: "/collection/search",

  my: "/my",
  passport: "/my/passport",
  saved: "/my/saved",
  profile: "/my/profile",
  emergency: "/my/emergency",
  nationality: "/my/nationality",
  language: "/my/language",
  location: "/my/location",
  account: "/my/account",
  intro: "/my/intro",

  ending: "/ending",
  recap: "/ending/recap",
  share: "/ending/share",
} as const;

export type Page = keyof typeof paths;
export const tabs = [
  { page: "discover", label: "발견" },
  { page: "base", label: "기지" },
  { page: "collection", label: "도감" },
  { page: "my", label: "마이" },
] as const satisfies readonly { page: Page; label: string }[];

export function isStreetMap(pathname: string) {
  return !!(matchPath(paths.streetMap, pathname) || matchPath(paths.streetPlace, pathname));
}

export function isFocusedMap(pathname: string) {
  return isStreetMap(pathname) || !!(matchPath(paths.placeMap, pathname) || matchPath(paths.districtMap, pathname));
}

function segment(id: string) {
  if (!id.trim() || id === "." || id === ".." || /[/\\?#%]/.test(id))
    throw new Error("잘못된 경로 ID");
  return id; // generatePath가 동적 세그먼트를 한 번 인코딩합니다.
}
export const href = {
  district: (districtId: string) =>
    generatePath(paths.district, { districtId: segment(districtId) }),
  districtMap: (districtId: string) =>
    generatePath(paths.districtMap, { districtId: segment(districtId) }),
  districtPlaces: (districtId: string) =>
    generatePath(paths.districtPlaces, { districtId: segment(districtId) }),
  streetPlace: (placeId: string) =>
    generatePath(paths.streetPlace, { placeId: segment(placeId) }),
  placeMap: (placeId: string) =>
    generatePath(paths.placeMap, { placeId: segment(placeId) }),
  course: (courseId: string) =>
    generatePath(paths.course, { courseId: segment(courseId) }),
  guide: (guideId: string) =>
    generatePath(paths.guide, { guideId: segment(guideId) }),
  place: (placeId: string) =>
    generatePath(paths.place, { placeId: segment(placeId) }),
  placeDetail: (placeId: string) =>
    generatePath(paths.placeDetail, { placeId: segment(placeId) }),
  tutorial: (gameId: string) =>
    generatePath(paths.tutorial, { gameId: segment(gameId) }),
  play: (gameId: string) =>
    generatePath(paths.play, { gameId: segment(gameId) }),
  result: (runId: string) =>
    generatePath(paths.result, { runId: segment(runId) }),
  cards: (runId: string) =>
    generatePath(paths.cards, { runId: segment(runId) }),
  chapterClear: (chapterId: string) =>
    generatePath(paths.chapterClear, { chapterId: segment(chapterId) }),
  comic: (chapterId: string) =>
    generatePath(paths.comic, { chapterId: segment(chapterId) }),
};
