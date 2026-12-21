import { href, paths } from "../../../shared/navigation/paths";
import { chapters, games } from "../../games";
import { useGameStore } from "../../progress";

export function useRecovery() {
  const { next, completed, cleared, pendingChapter } = useGameStore();
  const game = games.find((g) => g.code === next)!;
  const left = games.filter((g) => g.chapter === game.chapter && !cleared(g.code)).length;
  const percent = Math.round((completed / games.length) * 100);
  const finished = completed === games.length;
  const status = { game, percent, finished, pendingChapter, completed };
  if (finished) {
    return {
      ...status,
      name: "내 서울 탐사 기록",
      hint: "서울 데이터 복구 완료!",
      action: "엔딩 보기",
      resume: { to: paths.ending },
    };
  }
  if (pendingChapter) {
    return {
      ...status,
      name: chapters[pendingChapter - 1] + " 탐사 완료",
      hint: "이야기를 보면 다음 동네가 열려요",
      action: "다음 이야기 보기",
      resume: { to: href.comic(String(pendingChapter)) },
    };
  }
  return {
    ...status,
    name: game.code + " " + game.name,
    hint: (game.chapter ? "다음 큰 별까지 게임 " : "남은 보너스 게임 ") + left + "개",
    action: undefined,
    resume: { to: paths.exploration, state: { code: next } },
  };
}
