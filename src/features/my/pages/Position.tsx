import { myCopy } from "../data/copy";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { useGameStore } from "../../progress";
import { Switch } from "../ui/Switch";

export function Position() {
  const { state, update } = useGameStore();
  const t = myCopy(state.language);
  return (
    <div lang={t.lang} className="pr-settings pr-position">
      <Header backLabel={t.back} title={t.location} back={paths.my} />
      <div className="pr-location">
        <strong>{t.skip}</strong>
        <Switch
          title={t.skip}
          checked={state.location}
          toggle={() => update({ location: !state.location })}
        />
        <p>{t.locationHint}</p>
      </div>
    </div>
  );
}
