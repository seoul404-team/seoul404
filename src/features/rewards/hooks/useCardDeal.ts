import { useEffect, useState } from "react";
import { useLocation, useNavigationType } from "react-router";

// 초 단위: 카드가 뒷면으로 바로 나타남 → 같이 뒤집힘 → NEW!와 색종이 → 버튼
export const deal = { flip: 0.45, open: 0.75, end: 1.5 };

// 게임을 깨고 왔을 때만 카드를 뒤집어 보여준다. 뒤로 돌아왔거나 기지에서 이어서 왔거나 움직임을 줄인 기기에서는 다 받은 상태로 시작한다.
export function useCardDeal() {
  const type = useNavigationType();
  const { key, state } = useLocation();
  const [moving] = useState(() => (type !== "POP" || key === "default") && !state?.resumed && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === false);
  const [step, setStep] = useState<"deal" | "open" | "done">(moving ? "deal" : "done");
  useEffect(() => {
    if (step === "done") return;
    const wait = step === "deal" ? deal.open : deal.end - deal.open;
    const timer = window.setTimeout(() => setStep(step === "deal" ? "open" : "done"), wait * 1000);
    return () => clearTimeout(timer);
  }, [step]);
  return { moving, step, skip: () => setStep("done") };
}
