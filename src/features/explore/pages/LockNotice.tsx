import { chapters, games, gameTitle, type Game, type GameCode } from "../../games";
import { LineIcon } from "../../../shared/ui/LineIcon";

type Props = {
  target: Game;
  next: GameCode;
  pendingChapter?: number;
  fromPlace?: boolean;
};

function chapterRequirement(chapter: number) {
  return `${chapters[chapter - 2]}의 마지막 이야기를 보면 ${chapters[chapter - 1]} 탐사가 열려요.`;
}

export function LockNotice({ target, next, pendingChapter, fromPlace }: Props) {
  const current = games.find((g) => g.code === next)!;
  const goal = fromPlace
    ? `이 장소는 ${gameTitle(target)}에서 별 1개 이상을 받으면 열려요.`
    : `${gameTitle(target)} 단계는 아직 잠겨 있어요.`;
  const chapterHint = target.chapter > current.chapter ? chapterRequirement(target.chapter) : null;
  const guidance = pendingChapter
    ? chapterRequirement(pendingChapter + 1)
    : `지금은 ${gameTitle(current)}부터 순서대로 진행해 주세요.`;
  return (
    <p role="status" className="ga-lock-notice">
      <LineIcon name="lock" size={18} />
      <span>
        <strong>{goal}</strong>
        <br />
        {chapterHint && <>{chapterHint}<br /></>}
        {guidance}
      </span>
    </p>
  );
}
