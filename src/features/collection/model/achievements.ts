import { bookCopy } from "../data/copy";
import { chapters, games, type GameCode } from "../../games";
import type { State } from "../../progress";

export const categories = ["exploring", "starGoals", "gameGoals", "totals"] as const;
export type Category = typeof categories[number];

export type Achievement = {
  id:
    | "first" | "ten" | "hotteok" | "ramen" | "drone" | "walk" | "tour"
    | "namsan" | "mangwon" | "gangnam" | "seongsu" | "euljiro" | "seoul" | "landing"
    | "regular" | "week" | "earthling" | "sky" | "crispy" | "chef" | "tower"
    | "train" | "rider" | "honor" | "line" | "steps" | "wish" | "burn"
    | "crack" | "alien" | "lives" | "constellation" | "citizen";
  value: number;
  target: number;
  goal: string;
  code?: GameCode;
  chapter?: number;
  category: Category;
  title: string;
  detail: string;
  earned: boolean;
  progress?: string;
  item?: string;
  art?: string;
  lockedArt?: string;
};

type AchievementProgress = Pick<State, "best" | "highs" | "feats" | "plays"> & {
  openAll?: boolean;
  stars: number;
  cleared: (code: string) => boolean;
};

// 6-8 도감 · 업적. 기존 진행 기록만 조회하며 새 저장 키나 보상을 만들지 않는다.
export function achievements({ best, stars, cleared, highs, feats = {}, plays, openAll = false }: AchievementProgress, language = "한국어"): Achievement[] {
  const { t, local } = bookCopy(language);
  const highStar = (code: string) => cleared(code) ? best[code] ?? 0 : 0;
  const three = games.find((game) => highStar(game.code) >= 3);
  const max = games.length * 3;
  const river = ["2-2", "2-3"].filter(code => cleared(code)).length;
  const playCounts = games.map(game => plays[game.code] ?? 0);
  const countStars = (minimum: number) => games.filter(game => highStar(game.code) >= minimum).length;
  const challenge = (
    category: Category, id: Achievement["id"], item: string | undefined, goal: string,
    current: number, target: number, code?: GameCode,
    extra?: Pick<Achievement, "art" | "lockedArt"> & { label: string },
  ): Achievement => {
    // 자유 모드는 실제 기록을 덮어쓰지 않고 목표치만 표시한다.
    const value = openAll ? target : Math.min(current, target);
    return {
      id, category, title: t(id), item, code, goal, value, target, earned: value >= target,
      detail: extra?.label ?? goal, art: extra?.art, lockedArt: extra?.lockedArt,
      progress: extra ? undefined : value + " / " + target,
    };
  };
  // 예전에 뒤쪽 동네부터 한 기록도 있으므로, 게임을 하나라도 깬 동네를 센다.
  const districts = chapters.filter((_, i) =>
    games.some((game) => game.chapter === i + 1 && cleared(game.code)),
  ).length;
  const completed = countStars(1);
  return [
    challenge("starGoals", "first", undefined, t("three"), Math.max(...games.map(g => highStar(g.code))), 3, undefined,
      { label: three ? t("inGame", three.code) : t("three"), art: "star-smile", lockedArt: "star-empty" }),
    challenge("starGoals", "ten", undefined, t("collectStars"), stars, 10, undefined,
      { label: stars >= 10 ? t("tenDone") : t("stars", `${stars} / 10`), art: "star-gold", lockedArt: "star-empty" }),
    challenge("gameGoals", "hotteok", undefined, t("finish", "2-1"), Number(cleared("2-1")), 1, "2-1",
      { label: cleared("2-1") ? t("inGame", "2-1") : t("finish", "2-1"), art: "achievement-hotteok" }),
    challenge("gameGoals", "ramen", "한강 라면", t("ramenGoal"), highStar("2-2"), 3, "2-2",
      { label: t("ramenGoal"), lockedArt: "achievement-ramen-locked" }),
    challenge("gameGoals", "drone", "드론", t("finish", "2-3"), Number(cleared("2-3")), 1, "2-3",
      { label: t("finish", "2-3"), lockedArt: "achievement-drone-locked" }),
    { ...challenge("exploring", "walk", "벤치", t("walkGoal"), river, 2), lockedArt: "achievement-bench-locked" },
    challenge("exploring", "tour", "망원경", t("districtGoal"), districts, chapters.length, undefined,
      { label: t("areas", `${districts} / ${chapters.length}`), lockedArt: "achievement-view-locked" }),
    ...(["namsan", "mangwon", "gangnam", "seongsu", "euljiro"] as const).map((id, index) => {
      const chapter = index + 1;
      const areaGames = games.filter(game => game.chapter === chapter);
      const total = areaGames.reduce((sum, game) => sum + highStar(game.code), 0);
      const target = areaGames.length * 3;
      return {
        ...challenge("starGoals", id, undefined, t("areaGoal", local(chapters[index])), total, target, undefined,
          { label: t("stars", `${total} / ${target}`), art: "star-gold", lockedArt: "star-empty" }),
        chapter,
      };
    }),
    challenge("starGoals", "seoul", undefined, t("allStars"), stars, max, undefined,
      { label: t("stars", `${stars} / ${max}`), art: "star-gold", lockedArt: "star-empty" }),
    challenge("exploring", "landing", "자물쇠", t("gamesCleared"), completed, 1),
    challenge("exploring", "regular", "선글라스", t("gamesCleared"), completed, 5),
    challenge("totals", "week", "교통카드", t("totalPlays"), playCounts.reduce((sum, n) => sum + n, 0), 7),
    challenge("exploring", "earthling", "한복", t("gamesCleared"), completed, games.length),
    challenge("gameGoals", "sky", "케이블카", t("meters", "1-1"), highs["1-1"] ?? 0, 1000, "1-1"),
    challenge("gameGoals", "crispy", "돈까스 접시", t("triple", "1-2"), highStar("1-2"), 3, "1-2"),
    challenge("totals", "chef", "한강 라면", t("bowls"), feats["2-2"] ?? 0, 30, "2-2"),
    challenge("gameGoals", "tower", "책장", t("books"), highs["3-2"] ?? 0, 30, "3-2"),
    challenge("gameGoals", "train", "교통카드", t("triple", "3-3"), highStar("3-3"), 3, "3-3"),
    challenge("gameGoals", "rider", "따릉이", t("meters", "4-1"), highs["4-1"] ?? 0, 1000, "4-1"),
    challenge("gameGoals", "honor", "OX 팻말", t("triple", "4-2"), highStar("4-2"), 3, "4-2"),
    challenge("totals", "line", "쇼핑백", t("blocks"), feats["4-3"] ?? 0, 30, "4-3"),
    challenge("totals", "steps", "계단 블록", t("stairs"), feats["5-1"] ?? 0, 1080, "5-1"),
    challenge("totals", "wish", "소원 동전", t("coins"), feats["5-4"] ?? 0, 50, "5-4"),
    challenge("totals", "burn", "돈까스 접시", t("burnt"), feats["1-2"] ?? 0, 10, "1-2"),
    challenge("totals", "crack", "달고나", t("broken"), feats["5-2"] ?? 0, 5, "5-2"),
    challenge("totals", "alien", "OX 팻말", t("wrong"), feats["4-2"] ?? 0, 10, "4-2"),
    challenge("totals", "lives", "갓", t("repeat"), Math.max(...playCounts), 9),
    challenge("starGoals", "constellation", "망원경", t("threeGames"), countStars(3), 10),
    challenge("starGoals", "citizen", "노리개", t("twoGames"), countStars(2), games.length),
  ];
}
