import { useEffect, useState, type RefObject } from "react";

// 화면 가운데에 가장 가까운 장면의 번호. 맨 위에서는 첫 장면을 고르도록 조금 위를 본다.
export function useSceneInView(list: RefObject<HTMLElement | null>, id?: string) {
  const [inView, setInView] = useState(0);
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const pick = () => {
      const box = el.getBoundingClientRect();
      const focus = box.top + Math.min(box.height / 2, box.height / 4 + el.scrollTop);
      const gaps = [...el.querySelectorAll("[data-scene]")].map(scene => {
        const { top, height } = scene.getBoundingClientRect();
        return Math.abs(top + height / 2 - focus);
      });
      setInView(Math.max(0, gaps.indexOf(Math.min(...gaps))));
    };
    pick();
    el.addEventListener("scroll", pick, { passive: true });
    return () => el.removeEventListener("scroll", pick);
  }, [list, id]);
  return inView;
}
