import { byId, places, type Place } from "../../places";

type Schedule = {
  duration: string;
  times: Record<string, string>;
  walk: string;
  walkAfter: Record<string, number>;
  finish: string;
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
      duration: "총 6시간 30분", walk: "걷기 약 45분",
      times: { hanok: "10:00", tonkatsu: "11:20", cable: "12:25", tower: "13:00", piknic: "15:00" },
      walkAfter: { hanok: 20, tonkatsu: 3, cable: 5, tower: 15 },
      finish: "회현역 4번 출구까지 걸어서 8분",
    },
  },
  mangwon: {
    name: "서울 사람처럼 보내는 하루",
    text: "시장에서 간식을 고르고\n한강에 돗자리를 펼쳐요.",
    ids: ["market", "mangwon-10", "hotteok", "street", "mangwon-06", "mangwon-20", "river"],
    near: "riverside",
  },
  gangnam: {
    name: "빌딩 숲에 숨은 서울",
    text: "화려한 쇼핑 거리와 고요한 왕릉,\n강남의 두 얼굴을 만나요.",
    ids: ["gangnam-18", "gangnam-06", "gangnam-17", "gangnam-03", "coex", "starfield"],
  },
  seongsu: {
    name: "서울의 유행이 만들어지는 곳",
    text: "오래된 공장과 새로운 브랜드\n사이에서 내 취향을 찾아요.",
    ids: ["seongsu-03", "seongsu-08", "seongsu-17", "seongsu-04", "seongsu-23", "yeonmu", "forest"],
  },
  euljiro: {
    name: "서울의 시간이 쌓인 골목",
    text: "인쇄소의 기계 소리에서\n골목의 저녁 풍경까지 따라가요.",
    ids: ["euljiro-05", "euljiro-06", "euljiro-01", "euljiro-21", "euljiro-04", "euljiro-03", "euljiro-02"],
  },
} satisfies Record<string, WalkingCourse>;

export function isWalkingCourse(id: unknown): id is keyof typeof walkingCourses {
  return typeof id === "string" && Object.hasOwn(walkingCourses, id);
}

export const courses = {
  ...walkingCourses,
  hidden: { name: "{} 숨은 명소" },
  rain: { name: "비 오는 날 가기 좋은 곳" },
};

// 동네마다 실내에서 머물 수 있는 유명한 곳. 첫 장소의 사진을 추천 카드에 쓴다.
export const rainStops = {
  namsan: ["library", "huam-art", "piknic", "typewriter", "bakery"],
  mangwon: ["mangwon-07", "mangwon-06", "mangwon-05", "mangwon-21", "mangwon-17"],
  gangnam: ["starfield", "coex", "gangnam-07", "gangnam-04", "gangnam-14"],
  seongsu: ["seongsu-07", "seongsu-23", "seongsu-05", "seongsu-20", "seongsu-16"],
  euljiro: ["euljiro-08", "euljiro-01", "euljiro-09", "euljiro-23", "euljiro-26"],
};

export function courseStops(id: keyof typeof courses, area?: string) {
  if (id === "hidden") {
    return places.filter(p => p.area === (area ?? "euljiro") && p.game && !p.visitOnHold)
      .sort((a, b) => a.game!.localeCompare(b.game!) || (a.minStars ?? 1) - (b.minStars ?? 1));
  }
  const ids = id === "rain" ? rainStops[(area ?? "gangnam") as keyof typeof rainStops] : walkingCourses[id].ids;
  return ids.map(byId).filter((p): p is Place => !!p && !p.visitOnHold && !p.game);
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

// 첫 장소보다 코스를 잘 보여 주는 사진이 있으면 따로 고른다.
const covers: Record<string, string> = { gangnam: "coex" };

export function courseCover(id: keyof typeof courses, area: string | undefined, isOpen: (p: Place) => boolean) {
  const stops = courseStops(id, area);
  return stops.find(p => p.id === covers[id]) ?? stops.find(isOpen);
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
