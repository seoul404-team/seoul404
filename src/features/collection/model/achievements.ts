import { bookCopy } from "../data/copy";
import { chapters, games } from "../../games";
import type { State } from "../../progress";

type AchievementProgress = {
  best: State["best"];
  stars: number;
  cleared: (code: string) => boolean;
  canPlay: (code: string) => boolean;
};

// 6-8 도감 · 업적. 기존 진행 기록만 조회하며 새 저장 키나 보상을 만들지 않는다.
export function achievements({ best, stars, cleared, canPlay }: AchievementProgress, language = "한국어") {
  const { t } = bookCopy(language);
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
    { title: t("first"), earned: !!three, detail: three ? t("inGame", three.code) : t("three"), art: "star-smile", lockedArt: "star-empty" },
    { title: t("ten"), earned: stars >= 10, detail: stars >= 10 ? t("tenDone") : t("stars", `${stars} / 10`), art: "star-gold", lockedArt: "star-empty" },
    { title: t("hotteok"), earned: cleared("2-1"), detail: cleared("2-1") ? t("inGame", "2-1") : t("finish", "2-1"), art: "achievement-hotteok" },
    { title: t("ramen"), earned: highStar("2-2") >= 3, detail: t("ramenGoal"), item: "한강 라면", lockedArt: "achievement-ramen-locked" },
    { title: t("drone"), earned: cleared("2-3"), detail: t("finish", "2-3"), item: "드론", lockedArt: "achievement-drone-locked" },
    { title: t("walk"), earned: !!benchCard && cleared(benchCard.code), detail: t("bench"), item: "벤치", lockedArt: "achievement-bench-locked" },
    { title: t("tour"), earned: districts === chapters.length, detail: t("areas", `${districts} / ${chapters.length}`), item: "망원경", lockedArt: "achievement-view-locked" },
    { title: t("namsan"), earned: chapterStars >= namsan.length * 3, detail: t("stars", `${chapterStars} / ${namsan.length * 3}`), art: "star-gold", lockedArt: "star-empty" },
    { title: t("seoul"), earned: stars >= max, detail: t("stars", `${stars} / ${max}`), art: "star-gold", lockedArt: "star-empty" },
  ];
}
