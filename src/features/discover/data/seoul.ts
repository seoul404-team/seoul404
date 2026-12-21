import { areas, byId, type Place } from "../../places";

// 3455:48336, 48492. 핀 좌표는 430×932 시안의 좌상단 기준이며 실제 GPS가 아니다.
// 동네 핀은 2-2로, 개별 핀은 게임 기록에 따라 3-2 또는 3-3으로 연결한다.
export const seoulPins = [
  { x: 153, y: 203, icon: "bench", place: "riverside" },
  { x: 281, y: 227, icon: "telescope", area: "mangwon" },
  { x: 43, y: 431, icon: "drone", area: "namsan" },
  { x: 125, y: 364, icon: "ramen", place: "hotteok" },
  { x: 338, y: 414, icon: "ramen", place: "ilmi" },
  { x: 266, y: 562, icon: "bench", place: "night" },
  { x: 97, y: 655, icon: "telescope", area: "gangnam" },
] as const;

export const recommendations = [
  {
    id: "mangwon",
    name: "망원동 반나절 코스",
    text: "시장에서 먹거리를 사서\n한강공원으로 피크닉 가기 !",
  },
  {
    id: "rain",
    name: "비 오는 날 가기 좋은 곳",
    text: "별마당 도서관, 스타필드 등\n비는 피하고 뽀송하게 😊",
  },
  {
    id: "hidden",
    name: "한 블록 옆 숨은 명소",
    text: "큰길에서 한 블록 들어가, 지나치기 쉬운 장소 찾아보기.",
  },
];

export const featured = ["market", "hotteok", "tower"].map((id) => byId(id)!);

export function overviewPins(filtered: Place[], filter: string) {
  if (filter === "전체")
    return seoulPins.map((pin) => ({
      ...pin,
      district: "area" in pin ? pin.area : undefined,
      target: "place" in pin ? byId(pin.place) : undefined,
    }));
  // 필터 결과는 같은 동네끼리 묶고, 한 곳만 남으면 장소로 바로 연결한다.
  const groups = areas
    .map((area) => filtered.filter((place) => place.area === area))
    .filter((g) => g.length);
  return groups.map((group, index) => {
    const { x, y } = seoulPins[index];
    const single = group.length === 1;
    return {
      x,
      y,
      icon: single && group[0].game ? ("bench" as const) : ("telescope" as const),
      district: single ? undefined : group[0].area,
      target: single ? group[0] : undefined,
    };
  });
}
