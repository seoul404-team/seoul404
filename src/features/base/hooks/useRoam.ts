import { useEffect, useRef, useState } from "react";
import type { Placement, Room } from "../../progress";
import { displayItem, modelY } from "../model/room";
import { footprints, stroll, type Moment } from "../model/roam";

// 산책은 현재 화면에만 적용한다. 꾸미기와 저장에는 시작 위치만 전달된다.
export function useRoam(home: Placement, props: Room["props"], shelf: number, edge: number, depth: number, paused: boolean) {
  const [frame, setFrame] = useState<Moment>();
  const current = useRef<Placement>(home);
  useEffect(() => {
    if (paused) return;
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let timer: number;
    const resume = () => {
      window.clearTimeout(timer);
      if (media?.matches || document.hidden) {
        setFrame(undefined);
        return;
      }
      const p = current.current;
      const { y } = displayItem("포포", p, props, shelf, edge);
      // 화면이 짧아진 경우 이전 프레임이 새 산책 범위 밖에 남지 않게 한다.
      const steps = stroll({ ...p, y: Math.min(y, depth - 78) }, footprints(props, shelf, edge), depth);
      const tick = () => {
        const step = steps.next();
        if (step.done) return;
        const next = { ...step.value, y: modelY("포포", step.value.y, edge) };
        current.current = next;
        setFrame(next);
        timer = window.setTimeout(tick, next.ms);
      };
      tick();
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    media?.addEventListener?.("change", resume);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      media?.removeEventListener?.("change", resume);
    };
  }, [paused, props, edge, depth, shelf]);
  return { position: frame ?? current.current, action: paused ? "sit" as const : frame?.pose ?? "sit" };
}
