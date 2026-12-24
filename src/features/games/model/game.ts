import { games, type Game, type GameCode } from "../data/games";

export const gameTitle = (game: Game) => game.number + " " + game.name;
export const maxStars = games.length * 3;

// 별 4개마다 착용 아이템이 하나씩 열린다.
export const starsPerItem = 4;

// 결과 화면에서 다음 별까지 필요한 점수를 안내할 때만 사용합니다.
const goals: Record<GameCode, number> = {
  "1-1": 300,
  "1-2": 3000,
  "1-3": 350,
  "1-4": 108,
  "2-1": 2500,
  "2-2": 2000,
  "2-3": 180,
  "3-1": 45,
  "3-2": 15,
  "4-1": 450,
  "4-2": 800,
  "4-3": 1500,
  "5-1": 1200,
  "5-2": 2400,
  "5-3": 1200,
  "bonus-1": 400,
  "bonus-2": 600,
};

export function pointsToNextStar(code: GameCode, stars: number, score: number) {
  if (stars === 3) return 0;
  return Math.ceil((goals[code] * [10, 14, 22][stars]) / 10) - score;
}
