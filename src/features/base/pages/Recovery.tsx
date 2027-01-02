import { Link, useLocation, useNavigate } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { chapters, games } from "../../games";
import { RecoveryBoard } from "../ui/RecoveryBoard";
import { useRecovery } from "../hooks/useRecovery";

export function Recovery() {
  const { copy, name, percent, finished, completed, pendingChapter, hint, action, resume } = useRecovery();
  const { t } = copy;
  const navigate = useNavigate();
  const { state: from } = useLocation();
  // 마지막 카드에서 왔으면 마지막 이야기를 거쳐 엔딩으로 이어지고, 뒤로 가면 그 카드로 돌아간다.
  const run: string | undefined = finished ? from?.endingRun : undefined;
  const discoveryOrigin = from?.discoveryOrigin;
  const next = run
    ? { to: href.comic(String(chapters.length)), state: { ending: true, discoveryOrigin }, replace: true }
    : resume;
  return (
    <div className="rm-recovery" data-ending={!!run || undefined} lang={copy.lang}>
      <Header title={t("restore")} backLabel={copy.back} back={paths.base}
        onBack={run ? () => navigate(href.cards(run), { replace: true, state: { resumed: true, discoveryOrigin } }) : undefined} />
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
      <Link className="v-btn" {...next}>
        {run ? t("lastStory") : action ?? t("go")}
      </Link>
    </div>
  );
}
