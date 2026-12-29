import { gameCopy, type Game } from "../../games";
import { useLanguage } from "../../progress";
import { LineIcon } from "../../../shared/ui/LineIcon";

export function LockNotice({ target, fromPlace }: { target: Game; fromPlace?: boolean }) {
  const { t, title, area } = gameCopy(useLanguage());
  return (
    <p role="status" className="ga-lock-notice">
      <LineIcon name="lock" size={16} />
      <span>
        <strong>{t(fromPlace ? "fogPlace" : "fog", title(target))}</strong>
        <br />
        {t("fogLift", area(target.chapter - 1))}
      </span>
    </p>
  );
}
