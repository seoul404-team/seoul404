import { useState, type CSSProperties } from "react";
import { hiddenColor, popoColors } from "../../../shared/assets/popo";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { NewBadge } from "../../../shared/ui/NewBadge";
import { endingCopy } from "../data/copy";
import { backdrops, backdropStyle } from "../model/drawing";
import { CapsuleScene, HiddenScene, MachineScene } from "./CapsuleScenes";
import { Fanfare } from "./Fanfare";
import { useDotMotion } from "./useDotMotion";

const steps = [
  { title: "capsuleTitle", text: "capsuleText", art: "machine", Scene: MachineScene, ratio: 308 / 560 },
  { title: "newTitle", text: "newText", art: "capsule", Scene: CapsuleScene, ratio: 430 / 598 },
  { title: "hiddenTitle", text: "hiddenText", art: "hidden", Scene: HiddenScene, ratio: 1 },
] as const;

export function HiddenColor({ language, sound, wear, close }: { language: string; sound: boolean; wear: () => void; close: () => void }) {
  const { t, lang } = endingCopy(language);
  const [step, setStep] = useState(0);
  const { title, text, art, Scene, ratio } = steps[step];
  const motion = useDotMotion<HTMLDivElement>(art);
  const last = step === steps.length - 1;
  return (
    <div lang={lang} className="rc-page rc-gift" style={{ background: backdropStyle(backdrops.gift), color: "#fff" }}>
      <header className="rc-top">
        <button type="button" className="rc-close" aria-label={t("close")} onClick={close}><LineIcon name="close" /></button>
      </header>
      <h1 aria-live="polite">{t(title)}</h1>
      <p className="rc-text" style={{ color: backdrops.gift.soft }}>{t(text)}</p>
      <div className="rc-art" data-art={art} ref={motion}>
        <div key={art} className="rc-scene" style={{ "--ratio": ratio } as CSSProperties}><Scene /></div>
      </div>
      {/* 캡슐이 열릴 때 터지고, 다음 화면으로 넘어가도 끊기지 않는다. */}
      {step > 0 && <Fanfare sound={sound} />}
      {last ? (
        <>
          <div className="rc-colors" aria-hidden="true">
            {[0, 3, 4, 1, 2, hiddenColor].map((color, i) => <i key={color} data-new={color === hiddenColor} style={{ background: popoColors[color].chip, "--i": i } as CSSProperties}>{color === hiddenColor && <NewBadge />}</i>)}
          </div>
          <button type="button" className="v-btn rc-white" onClick={wear}>{t("wear")}</button>
          <button type="button" className="rc-later" onClick={close}>{t("later")}</button>
        </>
      ) : (
        <>
          <button type="button" className="rc-zone" aria-label={t(step ? "check" : "open")} onClick={() => setStep(step + 1)} />
          <p className="rc-hint">{t(step ? "checkHint" : "openHint")}</p>
        </>
      )}
    </div>
  );
}
