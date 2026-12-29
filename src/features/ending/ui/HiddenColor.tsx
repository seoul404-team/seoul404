import { useState, type CSSProperties } from "react";
import { hiddenColor, popoColors } from "../../../shared/assets/popo";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { NewBadge } from "../../../shared/ui/NewBadge";
import { backdrops, backdropStyle } from "../model/drawing";
import { CapsuleScene, HiddenScene, MachineScene } from "./CapsuleScenes";
import { Fanfare } from "./Fanfare";
import { useDotMotion } from "./useDotMotion";

const steps = [
  { title: "공유 보상으로\n??? 캡슐이 나왔어요", text: "눌러서 열어 보세요", art: "machine", Scene: MachineScene, ratio: 308 / 560 },
  { title: "처음 보는 색이에요", text: "포포한테 입혀 볼까요?", art: "capsule", Scene: CapsuleScene, ratio: 430 / 598 },
  { title: "포포 히든 컬러를\n받았어요", text: "포포네컷을 공유한 사람만 받는 색이에요", art: "hidden", Scene: HiddenScene, ratio: 1 },
] as const;

export function HiddenColor({ sound, wear, close }: { sound: boolean; wear: () => void; close: () => void }) {
  const [step, setStep] = useState(0);
  const { title, text, art, Scene, ratio } = steps[step];
  const motion = useDotMotion<HTMLDivElement>(art);
  const last = step === steps.length - 1;
  return (
    <div className="rc-page rc-gift" style={{ background: backdropStyle(backdrops.gift), color: "#fff" }}>
      <header className="rc-top">
        <button type="button" className="rc-close" aria-label="닫기" onClick={close}><LineIcon name="close" /></button>
      </header>
      <h1 aria-live="polite">{title}</h1>
      <p className="rc-text" style={{ color: backdrops.gift.soft }}>{text}</p>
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
          <button type="button" className="v-btn rc-white" onClick={wear}>지금 바꾸기</button>
          <button type="button" className="rc-later" onClick={close}>나중에</button>
        </>
      ) : (
        <>
          <button type="button" className="rc-zone" aria-label={step ? "확인하기" : "캡슐 열기"} onClick={() => setStep(step + 1)} />
          <p className="rc-hint">{step ? "눌러서 확인하기" : "캡슐을 눌러 보세요"}</p>
        </>
      )}
    </div>
  );
}
