import { myCopy } from "../data/copy";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Social } from "../../onboarding";
import { useGameStore } from "../../progress";

export function Account() {
  const { state, update } = useGameStore();
  const t = myCopy(state.language);
  return (
    <div lang={t.lang} className="pr-settings pr-account">
      <Header backLabel={t.back} title={t.account} back={paths.my} />
      <div className="pr-status">
        <strong>
          {state.linked ? state.linked + " " + t.demo : t.guest}
        </strong>
        <p>{t.device}</p>
      </div>
      {state.linked ? (
        <button className="v-btn light" onClick={() => update({ linked: "" })}>
          {t.unlink}
        </button>
      ) : (
        <Social />
      )}
    </div>
  );
}
