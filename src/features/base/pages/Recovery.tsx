import { Link } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { games } from "../../games";
import { RecoveryBoard } from "../ui/RecoveryBoard";
import { useRecovery } from "../hooks/useRecovery";

export function Recovery() {
  const { copy, name, percent, finished, completed, pendingChapter, hint, action, resume } = useRecovery();
  const { t } = copy;
  return (
    <div className="rm-recovery" lang={copy.lang}>
      <Header title={t("restore")} backLabel={copy.back} back={paths.base} />
      <strong>{percent}<span>%</span></strong>
      <p>
        {t("cleared", completed).replace("{total}", String(games.length))}
      </p>
      <RecoveryBoard />
      <section>
        <b>{finished ? hint : name}</b>
        <p>
          {finished
            ? t("final")
            : pendingChapter
              ? hint
              : t("circuit")}
        </p>
      </section>
      <Link className="v-btn" {...resume}>
        {action ?? t("go")}
      </Link>
    </div>
  );
}
