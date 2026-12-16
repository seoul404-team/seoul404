export type Game = {
  id: string;
  name: string;
  chapterId: string;
  open: boolean;
};
export type Run = {
  id: string;
  gameId: string;
  chapterId: string;
  chapterCleared: boolean;
  placeId: string;
  firstClear: boolean;
  stars: number;
};
export function resultTitle(run: Run) {
  if (run.stars === 0) return "다시 도전해 볼까요?";
  return run.firstClear ? "첫 클리어" : "재도전 성공";
}
