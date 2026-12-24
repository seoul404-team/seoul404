import { byId, places, type Place } from "../../places";

// 남산 하루 일정에 그려진 경유지 순서다. 다른 동네의 좌표로 사용하지 않는다.
export const namsanCoursePins = [
  [318, 42],
  [112, 46],
  [138, 74],
  [204, 104],
  [46, 86],
];

export const courses = {
  namsan: {
    name: "남산 하루 코스",
    ids: ["hanok", "tonkatsu", "cable", "tower", "piknic"],
    near: "jamdubong",
  },
  mangwon: { name: "망원동 반나절 코스", ids: ["market", "river", "street"], near: "riverside" },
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
  return ids.map(byId).filter((p): p is Place => !!p && !p.visitOnHold);
}

export function recommendations(area?: string) {
  const cards: { id: keyof typeof courses; text: string }[] = [];
  if (area === "namsan") cards.push({ id: area, text: "한옥마을에서 시작해\nN서울타워까지 5곳을 돌아요" });
  if (!area || area === "mangwon") cards.push({ id: "mangwon", text: "망원시장에서 한강공원을 지나\n망리단길까지 걸어봐요" });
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
