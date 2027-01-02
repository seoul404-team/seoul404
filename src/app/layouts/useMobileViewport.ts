import { useLayoutEffect } from "react";

// 모바일에서 주소창이 접힐 때 CSS 뷰포트와 실제 표시 영역의 갱신 시점이 다를 수 있다.
export function useMobileViewport() {
  useLayoutEffect(() => {
    const mobile = window.matchMedia?.("(max-width: 32rem)");
    if (!mobile) return;
    const viewport = window.visualViewport;
    const style = document.documentElement.style;
    let frame = 0;

    function measure() {
      frame = 0;
      if (!mobile?.matches) {
        style.removeProperty("--visible-height");
        return;
      }
      // 확대 중의 표시 영역은 앱 레이아웃의 높이로 쓰지 않는다.
      if (viewport && viewport.scale !== 1) return;
      const height = viewport?.height ?? window.innerHeight;
      if (height > 0) style.setProperty("--visible-height", height + "px");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }

    measure();
    viewport?.addEventListener("resize", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      document.removeEventListener("visibilitychange", schedule);
      style.removeProperty("--visible-height");
    };
  }, []);
}
