import { useLayoutEffect, useRef } from "react";
import { popoColors } from "../../../shared/assets/popo";
import type { GameCode } from "../../games";
import { roadAt, roadDistance, toMapPosition } from "../data/mapPoints";

// 30 × 26도트 자세 여덟 칸: 0 앉기, 1 눈 감기, 3·4 달리기
export const popoSheet = (color: number) =>
  `/v8/explore/popo-${popoColors[color] ? color : 0}.webp`;

// 게임을 하고 돌아오면 마지막에 있던 자리에서 다음 게임까지 걸어간다.
let lastStop: GameCode | undefined;

export function Walker({ target, color }: { target: GameCode; color: number }) {
  const popo = useRef<HTMLSpanElement>(null);
  const distance = useRef(roadDistance(lastStop ?? target));
  useLayoutEffect(() => {
    const element = popo.current!;
    const from = distance.current, to = roadDistance(target);
    let frame = 0, facing = 1;
    lastStop = target;
    function place(pose: number) {
      const { x, y } = roadAt(distance.current);
      Object.assign(element.style, toMapPosition({ x, y: y - 20 }));
      element.style.backgroundPositionX = (pose / 7) * 100 + "%";
      element.style.transform = `translate(-50%, -100%) scaleX(${facing})`;
      element.dataset.pose = pose ? "run" : "sit";
    }
    if (from === to || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== false) {
      distance.current = to;
      place(0);
      return;
    }
    // 아무리 멀어도 1초 안에 도착한다.
    const duration = Math.min(0.95, Math.max(0.35, Math.abs(to - from) / 420)) * 1000;
    let start = 0;
    function step(now: number) {
      start ||= now;
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
      const before = roadAt(distance.current).x;
      distance.current = from + (to - from) * eased;
      const dx = roadAt(distance.current).x - before;
      if (Math.abs(dx) > 0.15) facing = dx < 0 ? -1 : 1;
      if (t === 1) {
        facing = 1;
        place(0);
        return;
      }
      place(3 + (Math.floor((now - start) / 90) % 2));
      frame = requestAnimationFrame(step);
    }
    place(0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return (
    <span
      ref={popo}
      className="ga-walker"
      aria-hidden="true"
      style={{ backgroundImage: `url("${popoSheet(color)}")` }}
    />
  );
}
