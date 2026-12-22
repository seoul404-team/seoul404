import { chapters, games } from "../../games";
import type { State } from "../../progress";

type AchievementProgress = {
  best: State["best"];
  stars: number;
  cleared: (code: string) => boolean;
  canPlay: (code: string) => boolean;
};

// 6-8 도감 · 업적. 기존 진행 기록만 조회하며 새 저장 키나 보상을 만들지 않는다.
export function achievements({ best, stars, cleared, canPlay }: AchievementProgress) {
  const highStar = (code: string) => cleared(code) ? best[code] ?? 0 : 0;
  const three = games.find((game) => highStar(game.code) >= 3);
  const namsan = games.filter((game) => game.chapter === 1);
  const chapterStars = namsan.reduce((sum, game) => sum + highStar(game.code), 0);
  const max = games.length * 3;
  // 확정 시안은 벤치 카드 획득을 요구한다. 현행 보상 카탈로그에는 해당 카드가
  // 없으므로 다른 보상(망원정 등)을 임의로 획득 조건으로 바꾸지 않는다.
  const benchCard = games.find((game) => String(game.place) === "벤치" || String(game.item) === "벤치");
  const districts = chapters.filter((_, idx) => {
    const first = games.find((game) => game.chapter === idx + 1);
    return first && canPlay(first.code);
  }).length;
  return [
    { title: "첫 별 세 개", earned: !!three, detail: three ? `${three.code}에서 받음` : "한 게임에서 별 3개", art: "star-smile", lockedArt: "star-empty" },
    { title: "별 열 개", earned: stars >= 10, detail: stars >= 10 ? "별 10개 달성" : `별 ${stars} / 10`, art: "star-gold", lockedArt: "star-empty" },
    { title: "호떡 장인", earned: cleared("2-1"), detail: cleared("2-1") ? "2-1에서 받음" : "2-1 끝내기", art: "achievement-hotteok" },
    { title: "라면 고수", earned: highStar("2-2") >= 3, detail: "2-2 별 3개", item: "한강 라면", lockedArt: "achievement-ramen-locked" },
    { title: "드론쇼 관람", earned: cleared("2-3"), detail: "2-3 끝내기", item: "드론", lockedArt: "achievement-drone-locked" },
    { title: "한강 산책", earned: !!benchCard && cleared(benchCard.code), detail: "벤치 카드 얻기", item: "벤치", lockedArt: "achievement-bench-locked" },
    { title: "서울 구경", earned: districts === chapters.length, detail: `동네 ${districts} / ${chapters.length}`, item: "망원경", lockedArt: "achievement-view-locked" },
    { title: "남산 완벽", earned: chapterStars >= namsan.length * 3, detail: `별 ${chapterStars} / ${namsan.length * 3}`, art: "star-gold", lockedArt: "star-empty" },
    { title: "서울 완벽", earned: stars >= max, detail: `별 ${stars} / ${max}`, art: "star-gold", lockedArt: "star-empty" },
  ];
}
