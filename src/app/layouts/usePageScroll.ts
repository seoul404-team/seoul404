import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";
import { paths } from "../../shared/navigation/paths";

type Offset = [number, number];

// 뒤로 돌아왔을 때 같은 URL이라도 서로 다른 시트·목록의 위치를 섞지 않는다.
export function usePageScroll(step?: string) {
  const { key, pathname, state } = useLocation();
  const travel =
    pathname.startsWith(paths.discover) || pathname.startsWith("/places/") || pathname === paths.saved;
  // 잠금 안내와 바로 아래 동네 화면은 세로 목록과 가로 갤러리 위치를 공유한다.
  const districtKey = pathname.startsWith("/places/") && typeof state?.districtKey === "string" ? state.districtKey : undefined;
  const entry = travel ? districtKey ?? state?.guideOverlayKey ?? key : pathname;
  const ref = useRef<HTMLElement>(null);
  const records = useRef(new Map<string, Map<string, Offset>>());

  useLayoutEffect(() => {
    const viewport = ref.current!;
    if (!travel) {
      viewport.scrollTo(0, 0);
      return;
    }

    const history = records.current;
    const previous = history.get(entry);
    const offsets = new Map(previous);
    if (!previous && history.size >= 30) history.delete(history.keys().next().value!);
    history.set(entry, offsets);

    function elements() {
      const nodes = new Map([["viewport", viewport]]);
      for (const node of viewport.querySelectorAll<HTMLElement>("[data-restore-scroll]")) {
        nodes.set(node.dataset.restoreScroll!, node);
      }
      return nodes;
    }

    function restore() {
      for (const [id, node] of elements()) {
        const offset = previous?.get(id);
        if (offset) node.scrollTo(...offset);
        else if (id === "viewport") node.scrollTo(0, 0);
      }
    }
    restore();
    // 브라우저의 히스토리 복원과 레이아웃 계산이 끝난 후에도 내부 스크롤을 유지한다.
    const frame = previous && requestAnimationFrame(restore);
    const remember = (event: Event) => {
      if (event.type === "scroll" && event.target instanceof HTMLElement) {
        const node = event.target;
        const id = node === viewport ? "viewport" : node.dataset.restoreScroll;
        if (id) offsets.set(id, [node.scrollLeft, node.scrollTop]);
        return;
      }
      for (const [id, node] of elements()) offsets.set(id, [node.scrollLeft, node.scrollTop]);
    };
    // 스크롤 이벤트가 도착하기 전에 링크를 눌러 이동하는 경우도 기록한다.
    viewport.addEventListener("click", remember, true);
    viewport.addEventListener("scroll", remember, true);
    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      viewport.removeEventListener("click", remember, true);
      viewport.removeEventListener("scroll", remember, true);
    };
  }, [entry, key, travel, step]);
  return ref;
}
