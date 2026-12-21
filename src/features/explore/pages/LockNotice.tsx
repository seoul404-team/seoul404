import { chapters, games, gameTitle, type GameCode } from "../../games";
import { LineIcon } from "../../../shared/ui/LineIcon";

export function LockNotice({ next, pendingChapter }: { next: GameCode; pendingChapter?: number }) {
  const target = games.find((g) => g.code === next)!;
  return (
    <p role="status" className="ga-lock-notice">
      <LineIcon name="lock" size={18} />
      {pendingChapter
        ? chapters[pendingChapter - 1] +
          "의 마지막 이야기를 보면 " +
          chapters[pendingChapter] +
          " 탐사가 열려요."
        : gameTitle(target) + "에서 별 1개 이상을 받으면 다음 단계가 열려요."}
    </p>
  );
}
