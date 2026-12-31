import { useState } from "react";
import { useLocation, useNavigationType } from "react-router";

export type UnlockStep = "fly" | "light" | "card" | "done";

// 밀리초 단위: 카드가 받은 자리에 머묾 → 핀으로 들어감 → 빛이 번지는 동안 장소 카드가 올라옴
export const unlockBeats = { hold: 360, drop: 420, rise: 640 };

// 방금 명소를 열고 왔을 때만 보여준다. 뒤로 돌아왔거나 움직임을 줄인 기기에서는 다 열린 상태로 시작한다.
export function useUnlockScene(reveal: boolean) {
  const type = useNavigationType();
  const { key } = useLocation();
  const [played] = useState(() => reveal && (type !== "POP" || key === "default") &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === false);
  const [step, setStep] = useState<UnlockStep>(played ? "fly" : "done");
  const [skipped, setSkipped] = useState(false);
  return { played, step, setStep, skipped, skip: () => { setSkipped(true); setStep("done"); } };
}
