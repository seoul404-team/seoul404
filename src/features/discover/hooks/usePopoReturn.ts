import { useEffect, useRef, useState } from "react";

// 밀리초 단위
export const popoBeats = { hide: 420, rise: 760 };

// 열린 명소 카드를 닫으면 포포가 카드 뒤로 숨고(hide), 이어서 추천 시트 위 제자리로 올라온다(rise).
// 움직임을 줄인 기기에서는 바로 닫는다.
export function usePopoReturn(close: () => void) {
  const [popo, setPopo] = useState<"hide" | "rise">();
  const latest = useRef(close);
  useEffect(() => { latest.current = close; });
  useEffect(() => {
    if (!popo) return;
    const timer = window.setTimeout(() => {
      if (popo === "hide") latest.current();
      setPopo(popo === "hide" ? "rise" : undefined);
    }, popoBeats[popo]);
    return () => clearTimeout(timer);
  }, [popo]);
  return {
    popo,
    leave: () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === false ? setPopo("hide") : close(),
  };
}
