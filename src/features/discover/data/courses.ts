import { byId, places, type Place } from "../../places";

type Schedule = {
  heading: string;
  duration: string;
  times: Record<string, string>;
  walk?: string;
  walkAfter?: Record<string, number>;
  finish?: string;
};

export type WalkingCourse = {
  name: string;
  text: string;
  ids: string[];
  near?: string;
  schedule?: Schedule;
};

export const walkingCourses = {
  namsan: {
    name: "남산 하루 코스",
    text: "한옥마을에서 출발해\n남산과 카페 피크닉까지 돌아요",
    ids: ["hanok", "tonkatsu", "cable", "tower", "piknic"],
    near: "jamdubong",
    schedule: {
      heading: "하루 일정", duration: "총 6시간 30분", walk: "걷기 약 45분",
      times: { hanok: "10:00", tonkatsu: "11:20", cable: "12:25", tower: "13:00", piknic: "15:00" },
      walkAfter: { hanok: 20, tonkatsu: 3, cable: 5, tower: 15 },
      finish: "회현역 4번 출구까지 걸어서 8분",
    },
  },
  mangwon: {
    name: "망원동 반나절 코스",
    text: "망원시장에서 한강공원을 지나\n망리단길까지 걸어봐요",
    ids: ["market", "river", "street"], near: "riverside",
  },
  gangnam: {
    name: "강남 반나절 코스",
    text: "선정릉에서 코엑스를 지나\n봉은사까지 둘러봐요",
    ids: ["gangnam-17", "coex", "gangnam-03"],
    schedule: {
      heading: "추천 일정", duration: "반나절",
      times: { "gangnam-17": "10:30", coex: "12:00", "gangnam-03": "13:30" },
    },
  },
  seongsu: {
    name: "성수 반나절 코스",
    text: "서울숲 산책으로 시작해\n연무장길과 성수의 가게를 둘러봐요",
    ids: ["forest", "yeonmu", "seongsu-16", "seongsu-05"],
    schedule: {
      heading: "추천 일정", duration: "반나절",
      times: { forest: "10:30", yeonmu: "11:45", "seongsu-16": "13:00", "seongsu-05": "14:00" },
    },
  },
  euljiro: {
    name: "을지로 반나절 코스",
    text: "청계천에서 세운상가와 인쇄골목을 지나\n방산시장까지 걸어요",
    ids: ["euljiro-02", "euljiro-01", "euljiro-04", "euljiro-05"],
    schedule: {
      heading: "추천 일정", duration: "반나절",
      times: { "euljiro-02": "11:00", "euljiro-01": "11:45", "euljiro-04": "13:00", "euljiro-05": "14:00" },
    },
  },
} satisfies Record<string, WalkingCourse>;

export function isWalkingCourse(id: unknown): id is keyof typeof walkingCourses {
  return typeof id === "string" && Object.hasOwn(walkingCourses, id);
}

export const courses = {
  ...walkingCourses,
  // 을지로4가역 인근의 세 장소를 게임 해금 순서로 보여준다.
  hidden: { name: "한 블록 옆 숨은 명소", ids: ["euljiro-32", "euljiro-31", "euljiro-30"] },
  rain: {
    name: "비 오는 날 가기 좋은 곳",
    ids: ["coex", "starfield"],
  },
};

const rainStops: Record<string, string[]> = {
  namsan: ["library", "piknic"],
  mangwon: ["mangwon-05", "mangwon-06"],
  gangnam: courses.rain.ids,
  seongsu: ["seongsu-07", "seongsu-05"],
  euljiro: ["euljiro-01", "euljiro-08"],
};

export function courseStops(id: keyof typeof courses, area?: string) {
  if (area && id === "hidden" && area !== "euljiro") {
    return places.filter(p => p.area === area && p.game && !p.visitOnHold)
      .sort((a, b) => a.game!.localeCompare(b.game!) || (a.minStars ?? 1) - (b.minStars ?? 1)).slice(0, 3);
  }
  const ids = id === "rain" && area ? rainStops[area] : courses[id].ids;
  return ids.map(byId).filter((p): p is Place => !!p && !p.visitOnHold && (!isWalkingCourse(id) || !p.game));
}

export function recommendations(area?: string) {
  const cards: { id: keyof typeof courses; text: string }[] = [];
  const walking = area ? [area].filter(isWalkingCourse) : ["mangwon", "namsan", "gangnam", "seongsu", "euljiro"] as const;
  for (const id of walking) cards.push({ id, text: walkingCourses[id].text });
  const [first, second] = courseStops("rain", area);
  if (first && second) cards.push({
    id: "rain",
    text: area === "namsan" ? "남산도서관과 카페 피크닉\n비는 피하고 뽀송하게" : first.name + " · " + second.name + "\n실내에서 비를 피해요",
  });
  if (courseStops("hidden", area).length) cards.push({ id: "hidden", text: "큰길에서 한 블록 들어가\n지나치기 쉬운 곳을 찾아봐요" });
  return cards;
}

const captions: Record<string, string> = {
  hanok: "볼거리 · 한옥 마당을 걸어요", jamdubong: "볼거리 · 서울 도심을 내려다봐요",
  tower: "볼거리 · 서울을 한눈에 봐요", cable: "볼거리 · 숲 위로 올라가요",
  tonkatsu: "먹거리 · 돈까스", piknic: "카페/바 · 문화공간 카페",
  market: "먹거리 · 가볍게 먹기 좋아요", river: "산책 · 강을 보며 쉬어요", street: "볼거리 · 작은 가게를 구경해요",
};

export function caption(place: Place) {
  return captions[place.id] ?? (place.summary ? place.category + " · " + place.summary : place.info);
}
