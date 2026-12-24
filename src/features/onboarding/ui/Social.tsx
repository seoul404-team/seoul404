import { common, languageKey } from "../../../shared/i18n";
import { useGameStore } from "../../progress";
import { welcomeCopy } from "../model/copy";

const providers = ["Kakao", "Google", "Apple"];

export function Social({ onContinue }: { onContinue?: () => void }) {
  const { state } = useGameStore();
  const copy = welcomeCopy(state.language);
  return (
    <section className="pr-social" lang={onContinue && copy.lang}>
      {providers.map((icon, index) => (
        <button key={icon} className="v-btn light" onClick={onContinue} disabled={!onContinue}>
          <img width="20" height="20" alt="" src={"/v8/profile/" + icon + ".svg"} />
          {onContinue ? copy.providers[index] : common[languageKey(state.language)].connect(icon)}
        </button>
      ))}
    </section>
  );
}
