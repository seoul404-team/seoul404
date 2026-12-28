// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { matchRoutes } from "react-router";
import { createSeoulRoutes } from "../src/app/router";
import { href, paths, type Page } from "../src/shared/navigation/paths";

const routes = createSeoulRoutes();

// 팀이 공유한 V8 주소를 고정해 경로와 등록부가 동시에 바뀌어도 감지합니다.
const entries: Record<Page, string> = {
  onboarding: "/onboarding",
  discover: "/discover",
  streetMap: "/discover/map",
  streetPlace: "/discover/map/market",
  district: "/discover/districts/namsan",
  districtMap: "/discover/districts/namsan/map",
  districtPlaces: "/discover/districts/namsan/places",
  placeMap: "/discover/places/tower/map",
  placeList: "/discover/places",
  course: "/discover/courses/rain",
  guides: "/discover/guides",
  guide: "/discover/guides/metro",
  place: "/places/ilmi",
  placeDetail: "/places/tonkatsu/detail",
  base: "/base",
  tripDates: "/base/trip-dates",
  customize: "/base/customize",
  recovery: "/base/recovery",
  exploration: "/explore",
  gameList: "/explore/games",
  tutorial: "/games/1-1/tutorial",
  play: "/games/5-4/play",
  result: "/runs/session1/result",
  cards: "/runs/session1/cards",
  chapterClear: "/chapters/1/clear",
  comic: "/chapters/5/comic",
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
};

describe("V8 라우터", () => {
  it("41개 경로를 각각 한 번만 등록한다", () => {
    const registered = routes[0].children!.map((r) => r.path).filter((p) => p && p !== "*");
    expect(new Set(registered).size).toBe(41);
    expect(registered.sort()).toEqual(Object.values(paths).sort());
  });

  it.each([paths.base, paths.customize, paths.exploration])("%s 진입 시 별도의 화면 파일을 요청하지 않는다", (url) => {
    const route = matchRoutes(routes, url)?.at(-1)?.route;
    expect(route?.element).toBeDefined();
    expect(route?.lazy).toBeUndefined();
  });

  for (const [id, url] of Object.entries(entries)) {
    it(url, () => {
      expect(matchRoutes(routes, url)?.at(-1)?.route.id).toBe(id);
    });
  }

  it("한글과 공백을 한 번만 인코딩하고 쿼리나 다른 경로가 된 ID는 거부한다", () => {
    const url = href.district("망원 동");
    expect(matchRoutes(routes, url)?.at(-1)?.params.districtId).toBe("망원 동");
    expect(href.placeDetail("tonkatsu")).toBe(entries.placeDetail);
    expect(() => href.place("p1?tab=items")).toThrow();
    expect(() => href.play("../")).toThrow();
    expect(() => href.result("abc#section")).toThrow();
  });
});
