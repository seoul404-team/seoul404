import type { GameCode } from "../../games";

type ChapterCode = Exclude<GameCode, "3-3">;
type Suggestion = { name: string } & ({ id: string } | { mapUrl: string });

// 종합 3638:109414. 카드 보상과 별개로 제시하는 A/B 순서입니다.
// 카탈로그에 없는 세부 지점은 시안의 지도 링크만 사용합니다.
const nearby: Record<ChapterCode, readonly [Suggestion, Suggestion]> = {
  "1-1": [
    { name: "잠두봉 포토아일랜드", id: "jamdubong" },
    { name: "소요쉼터", mapUrl: "https://www.google.com/maps/search/?api=1&query=서울%20소요쉼터%20용산구%20후암동%20406-97" },
  ],
  "1-2": [
    { name: "일미집", id: "ilmi" },
    { name: "내고향식당", mapUrl: "https://www.google.com/maps/search/?api=1&query=서울%20내고향식당%20중구%20남대문시장길%2018-3" },
  ],
  "1-3": [
    { name: "백범광장으로 내려가는 성곽길", mapUrl: "https://www.google.com/maps/search/?api=1&query=37.557160,126.979963" },
    { name: "남산 북측순환로", mapUrl: "https://www.google.com/maps/search/?api=1&query=서울%20남산%20북측순환로%20중구%20남산공원길%20일대%20·%20북측순환로%20(국립극장%20방향)" },
  ],
  "2-1": [
    { name: "우이락 망원본점", id: "mangwon-09" },
    { name: "큐스닭강정", id: "mangwon-10" },
  ],
  "2-2": [
    { name: "난지 자전거공원 옆 잔디광장", id: "mangwon-22" },
    { name: "망원정", id: "riverside" },
  ],
  "2-3": [
    { name: "월드컵대교 북단 강변", id: "mangwon-23" },
    { name: "선유도 야간 산책길", id: "mangwon-08" },
  ],
  "3-1": [
    { name: "봉은사 판전 앞", id: "gangnam-03" },
    { name: "선정릉 정릉 가는 오솔길", id: "gangnam-17" },
  ],
  "3-2": [
    { name: "콜링북스", id: "gangnam-19" },
    { name: "최인아책방 선릉점", id: "gangnam-25" },
  ],
  "4-1": [
    { name: "살곶이 다리", id: "seongsu-25" },
    { name: "응봉산 팔각정", id: "seongsu-26" },
  ],
  "4-2": [
    { name: "로우키 성수점", id: "seongsu-18" },
    { name: "도토리오븐", id: "seongsu-29" },
  ],
  "4-3": [
    { name: "무신사 킥스 성수", id: "seongsu-08" },
    { name: "SHOP LCDC (LCDC SEOUL 2F)", id: "seongsu-24" },
  ],
  "5-1": [
    { name: "백팔", mapUrl: "https://www.google.com/maps/search/?api=1&query=37.546807,126.980892" },
    { name: "더백푸드트럭", id: "burger" },
  ],
  "5-2": [
    { name: "뜰안", id: "euljiro-34" },
    { name: "신옛찻집", mapUrl: "https://www.google.com/maps/search/?api=1&query=서울%20신옛찻집%20종로구%20인사동길%2047-8" },
  ],
  "5-3": [
    { name: "한국은행 화폐박물관", mapUrl: "https://www.google.com/maps/search/?api=1&query=서울%20한국은행%20화폐박물관%20중구%20남대문로%2039" },
    { name: "명동교자 본점", id: "euljiro-16" },
  ],
  "5-4": [
    { name: "강산옥", mapUrl: "https://www.google.com/maps/search/?api=1&query=37.568914,126.999405" },
    { name: "은주정", id: "euljiro-14" },
  ],
};

// 장소 카드를 주지 않는 게임에도 근처 여행지는 있을 수 있다.
export const hasNearby = (code: GameCode): code is ChapterCode => code !== "3-3";

export function recommendationsFor(code: GameCode, cleared: (code: GameCode) => boolean) {
  if (!hasNearby(code) || !cleared(code)) return [];
  return nearby[code];
}
