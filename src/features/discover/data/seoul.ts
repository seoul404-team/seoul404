import { byId, type Place } from "../../places";

// 2-1 서울 개요도(430×932). 동네별 고정 앵커이며 GPS 좌표가 아니다.
// 서울 개요도에는 동네별 버튼만 표시한다.
const districts = [
  { area: "mangwon", x: 64, y: 244, icon: "telescope" },
  { area: "euljiro", x: 220, y: 214, icon: "ramen" },
  { area: "namsan", x: 145, y: 443, icon: "drone" },
  { area: "seongsu", x: 339, y: 377, icon: "bench" },
  { area: "gangnam", x: 269, y: 607, icon: "telescope" },
] as const;

export const recommendations = [
  { id: "mangwon", text: "시장에서 먹거리를 사서\n한강공원으로 피크닉 가기!" },
  { id: "rain", text: "코엑스와 별마당도서관에서\n비를 피해 실내 산책하기" },
  { id: "hidden", text: "을지로 골목에 숨어 있는\n세 곳을 게임으로 열어 보기" },
] as const;

export function featured() {
  return ["market", "tower", "gangnam-03", "seongsu-07", "euljiro-27", "mangwon-09"]
    .map(byId)
    .filter((p): p is Place => !!p && !p.game && !p.visitOnHold);
}

export function overviewPins(results: Place[]) {
  return districts
    .map((pin) => ({ ...pin, members: results.filter((p) => p.area === pin.area) }))
    .filter(({ members }) => members.length);
}
