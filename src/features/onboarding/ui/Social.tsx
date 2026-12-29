import { common, languageKey } from "../../../shared/i18n";
import { useGameStore } from "../../progress";
import { welcomeCopy } from "../model/copy";

import kakao from "../../../../public/v8/profile/Kakao.svg?inline";
import google from "../../../../public/v8/profile/Google.svg?inline";
import apple from "../../../../public/v8/profile/Apple.svg?inline";

const providers = [
  { name: "Kakao", icon: kakao },
  { name: "Google", icon: google },
  { name: "Apple", icon: apple },
] as const;

export function Social({ onContinue }: { onContinue?: () => void }) {
  const { state } = useGameStore();
  const copy = welcomeCopy(state.language);
  return (
    <section className="pr-social" lang={onContinue && copy.lang}>
      {providers.map(({ name, icon }, index) => (
        <button key={name} className="v-btn light" onClick={onContinue} disabled={!onContinue}>
          <img width="20" height="20" alt="" src={icon} />
          {onContinue ? copy.providers[index] : common[languageKey(state.language)].connect(name)}
        </button>
      ))}
    </section>
  );
}
