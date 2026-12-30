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

export function Social({ onContinue }: { onContinue: () => void }) {
  const { state, update } = useGameStore();
  const copy = welcomeCopy(state.language);
  return (
    <section className="pr-social" lang={copy.lang}>
      {providers.map(({ name, icon }, index) => (
        <button key={name} className="v-btn light" onClick={() => {
          // 실제 인증 없이 고른 서비스만 기억해 MY에 표시한다.
          update({ linked: name });
          onContinue();
        }}>
          <img width="20" height="20" alt="" src={icon} />
          {copy.providers[index]}
        </button>
      ))}
    </section>
  );
}
