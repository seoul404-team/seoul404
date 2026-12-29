import { useEffect, useRef } from "react";

// 도트 게임처럼 1초에 15번만 바뀌게 한다. 이 안의 CSS 애니메이션을 멈춰 두고 시간을 끊어서 넘긴다.
export function useDotMotion<T extends HTMLElement>(scene: string) {
  const root = useRef<T>(null);
  useEffect(() => {
    if (!root.current?.getAnimations) return;
    const begun = new Map<Animation, number>();
    let request = requestAnimationFrame(function tick(now) {
      for (const motion of root.current?.getAnimations({ subtree: true }) ?? []) {
        if (motion.playState === "finished") continue;
        let begin = begun.get(motion);
        if (begin === undefined) {
          begin = now - Number(motion.currentTime ?? 0);
          begun.set(motion, begin);
          motion.pause();
        }
        const time = Math.floor((now - begin) * 15 / 1000) * 1000 / 15;
        if (time >= Number(motion.effect?.getComputedTiming().endTime)) motion.finish();
        else motion.currentTime = time;
      }
      request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [scene]);
  return root;
}
