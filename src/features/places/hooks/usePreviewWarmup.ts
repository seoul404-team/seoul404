import { useEffect, useRef } from "react";
import { canPrefetch } from "../data/photoIntent";
import { getPlacePhoto } from "../data/photos";

// 목록 전체를 내려받지 않도록 화면마다 잠시 머문 항목 두 곳까지만 준비한다.
export function usePreviewWarmup(key: string) {
  const scope = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!scope.current || scope.current.closest("[inert]") || !canPrefetch() || typeof IntersectionObserver === "undefined") return;
    const visible = new Set<Element>();
    let timer: number | undefined;
    let remaining = 2;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.5) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        for (const link of visible) {
          if (!remaining) break;
          const id = link.getAttribute("data-preview-photo");
          if (!id) continue;
          observer.unobserve(link);
          visible.delete(link);
          void getPlacePhoto(id);
          remaining--;
        }
        if (!remaining) observer.disconnect();
      }, 200);
    }, { threshold: 0.5 });
    scope.current.querySelectorAll("[data-preview-photo]").forEach((link) => observer.observe(link));
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [key]);
  return scope;
}
