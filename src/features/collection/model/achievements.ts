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
    category: Category, id: Achievement["id"], goal: string,
    current: number, target: number, code?: GameCode,
    label?: string,
  ): Achievement => {
    // 자유 모드는 실제 기록을 덮어쓰지 않고 목표치만 표시한다.
    const value = openAll ? target : Math.min(current, target);
    return {
      id, category, title: t(id), code, goal, value, target, earned: value >= target,
      detail: label ?? goal,
      progress: label ? undefined : value + " / " + target,
    };
  };
  // 예전에 뒤쪽 동네부터 한 기록도 있으므로, 게임을 하나라도 깬 동네를 센다.
  const districts = chapters.filter((_, i) =>
    games.some((game) => game.chapter === i + 1 && cleared(game.code)),
  ).length;
  const completed = countStars(1);
  return [
    challenge("starGoals", "first", t("three"), Math.max(...games.map(g => highStar(g.code))), 3, undefined,
      three ? t("inGame", three.code) : t("three")),
    challenge("starGoals", "ten", t("collectStars"), stars, 10, undefined,
      stars >= 10 ? t("tenDone") : t("stars", `${stars} / 10`)),
    challenge("gameGoals", "hotteok", t("finish", "2-1"), Number(cleared("2-1")), 1, "2-1",
      cleared("2-1") ? t("inGame", "2-1") : t("finish", "2-1")),
    challenge("gameGoals", "ramen", t("ramenGoal"), highStar("2-2"), 3, "2-2",
      t("ramenGoal")),
    challenge("gameGoals", "drone", t("finish", "2-3"), Number(cleared("2-3")), 1, "2-3",
      t("finish", "2-3")),
    challenge("exploring", "walk", t("walkGoal"), river, 2),
    challenge("exploring", "tour", t("districtGoal"), districts, chapters.length, undefined,
      t("areas", `${districts} / ${chapters.length}`)),
    ...(["namsan", "mangwon", "gangnam", "seongsu", "euljiro"] as const).map((id, index) => {
      const chapter = index + 1;
      const areaGames = games.filter(game => game.chapter === chapter);
      const total = areaGames.reduce((sum, game) => sum + highStar(game.code), 0);
      const target = areaGames.length * 3;
      return {
        ...challenge("starGoals", id, t("areaGoal", local(chapters[index])), total, target, undefined,
          t("stars", `${total} / ${target}`)),
        chapter,
      };
    }),
    challenge("starGoals", "seoul", t("allStars"), stars, max, undefined,
      t("stars", `${stars} / ${max}`)),
    challenge("exploring", "landing", t("gamesCleared"), completed, 1),
    challenge("exploring", "regular", t("gamesCleared"), completed, 5),
    challenge("totals", "week", t("totalPlays"), playCounts.reduce((sum, n) => sum + n, 0), 7),
    challenge("exploring", "earthling", t("gamesCleared"), completed, games.length),
    challenge("gameGoals", "sky", t("meters", "1-1"), highs["1-1"] ?? 0, 1000, "1-1"),
    challenge("gameGoals", "crispy", t("triple", "1-2"), highStar("1-2"), 3, "1-2"),
    challenge("totals", "chef", t("bowls"), feats["2-2"] ?? 0, 30, "2-2"),
    challenge("gameGoals", "tower", t("books"), highs["3-2"] ?? 0, 30, "3-2"),
    challenge("gameGoals", "train", t("triple", "3-3"), highStar("3-3"), 3, "3-3"),
    challenge("gameGoals", "rider", t("meters", "4-1"), highs["4-1"] ?? 0, 1000, "4-1"),
    challenge("gameGoals", "honor", t("triple", "4-2"), highStar("4-2"), 3, "4-2"),
    challenge("totals", "line", t("blocks"), feats["4-3"] ?? 0, 30, "4-3"),
    challenge("totals", "steps", t("stairs"), feats["5-1"] ?? 0, 1080, "5-1"),
    challenge("totals", "wish", t("coins"), feats["5-4"] ?? 0, 50, "5-4"),
    challenge("totals", "burn", t("burnt"), feats["1-2"] ?? 0, 10, "1-2"),
    challenge("totals", "crack", t("broken"), feats["5-2"] ?? 0, 5, "5-2"),
    challenge("totals", "alien", t("wrong"), feats["4-2"] ?? 0, 10, "4-2"),
    challenge("totals", "lives", t("repeat"), Math.max(...playCounts), 9),
    challenge("starGoals", "constellation", t("threeGames"), countStars(3), 10),
    challenge("starGoals", "citizen", t("twoGames"), countStars(2), games.length),
  ];
}
