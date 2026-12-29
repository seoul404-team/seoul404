import { chapters, gameTitle, type Game } from "../../games";
import { LineIcon } from "../../../shared/ui/LineIcon";

export function LockNotice({ target, fromPlace }: { target: Game; fromPlace?: boolean }) {
  return (
    <p role="status" className="ga-lock-notice">
      <LineIcon name="lock" size={16} />
      <span>
        <strong>
          {fromPlace
            ? `이 장소는 ${gameTitle(target)}에서 별 1개 이상을 받으면 열려요.`
            : `${gameTitle(target)} 단계는 안개에 덮여 있어요.`}
        </strong>
        <br />
        {chapters[target.chapter - 2]}까지 모두 깨면 안개가 걷혀요.
      </span>
    </p>
  );
}
