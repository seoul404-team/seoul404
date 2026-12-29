import { useLayoutEffect, useRef, useState, type RefObject } from "react";

// 0은 접힘, 1은 절반, 2는 끝까지 올린 상태다.
export type SheetStep = 0 | 1 | 2;
type Drag = { id: number; x: number; y: number; scale: number; base: number; on: boolean; scroll?: number; trail: [number, number][] };

const steps: SheetStep[] = [0, 1, 2];
const beside = (step: SheetStep, up: boolean) => steps[Math.max(0, Math.min(2, step + (up ? 1 : -1)))];

// 시트 어디를 끌거나 스크롤해도 단계가 바뀐다. 끝까지 올린 뒤에는 목록이 먼저 움직이고, 맨 위에서 내리면 시트가 내려온다.
export function useSheetSteps({ sheet, list, step, stops, change }: {
  sheet: RefObject<HTMLElement | null>;
  list: RefObject<HTMLElement | null>;
  step: SheetStep;
  // 접힌 위치를 기준으로 한 단계별 이동 거리
  stops: readonly [number, number, number];
  change: (step: SheetStep) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const live = useRef({ step, stops, change });
  useLayoutEffect(() => { live.current = { step, stops, change }; });

  useLayoutEffect(() => {
    const panel = sheet.current!;
    let drag: Drag | null = null;
    let suppressClick = false;
    let wheel = { at: -Infinity, mode: "" };
    const inDialog = (event: Event) => !!(event.target as Element).closest("dialog, [role=dialog]");
    const onHandle = (event: Event) => !!(event.target as Element).closest(".sm-handle");
    const scrolled = () => (list.current?.scrollTop ?? 0) > 0;
    function move(next: SheetStep) {
      if (next !== live.current.step) live.current.change(next);
    }
    function down(event: PointerEvent) {
      if (event.button || !event.isPrimary || inDialog(event)) return;
      suppressClick = false;
      // 끝까지 올린 목록의 터치 스크롤은 브라우저에 맡긴다.
      if (live.current.step === 2 && event.pointerType === "touch" && !onHandle(event)) return;
      const box = panel.getBoundingClientRect();
      const scale = box.width / panel.offsetWidth || 1;
      const base = (box.top - panel.parentElement!.getBoundingClientRect().top) / scale - panel.offsetTop;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, scale, base, on: false, trail: [] };
    }
    function track(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (drag.scroll !== undefined) {
        if (list.current) list.current.scrollTop = drag.scroll - dy / drag.scale;
        return;
      }
      if (!drag.on) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= 8) return;
        // 가로로 끌면 코스와 장소 목록이 움직인다.
        if (Math.abs(dx) >= Math.abs(dy)) { drag = null; return; }
        suppressClick = true;
        panel.setPointerCapture?.(event.pointerId);
        if (live.current.step === 2 && !onHandle(event) && (dy < 0 || scrolled())) {
          drag.scroll = list.current?.scrollTop ?? 0;
          return;
        }
        drag.on = true;
        setDragging(true);
      }
      drag.trail = [...drag.trail, [event.timeStamp, dy] as [number, number]].slice(-5);
      panel.style.setProperty("--sm-drag-y", `${drag.base + dy / drag.scale}px`);
    }
    function up(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      const { on, base, scale, trail, y } = drag;
      drag = null;
      if (!on) return;
      setDragging(false);
      const { step, stops } = live.current;
      const dy = event.clientY - y;
      const [first, last] = [trail[0], trail[trail.length - 1]];
      const speed = last[0] > first[0] && event.timeStamp - last[0] < 80 ? (last[1] - first[1]) / (last[0] - first[0]) : 0;
      const target = base + (dy + speed * 160) / scale;
      const nearest = steps.reduce((a, b) => Math.abs(stops[b] - target) < Math.abs(stops[a] - target) ? b : a);
      move(nearest === step && Math.abs(dy) >= 36 ? beside(step, dy < 0) : nearest);
    }
    function cancel(event: PointerEvent) {
      if (drag?.id !== event.pointerId) return;
      if (drag.on) setDragging(false);
      drag = null;
    }
    function click(event: MouseEvent) {
      if (!suppressClick || event.detail === 0) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }
    function roll(event: WheelEvent) {
      if (event.ctrlKey || inDialog(event) || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      // 관성으로 이어지는 스크롤은 한 번의 동작으로 보고 한 단계만 움직인다.
      const fresh = event.timeStamp - wheel.at > 160;
      wheel.at = event.timeStamp;
      if (fresh) wheel.mode = live.current.step === 2 && (event.deltaY > 0 || scrolled()) ? "list" : "sheet";
      if (wheel.mode === "list") return;
      event.preventDefault();
      if (fresh) move(beside(live.current.step, event.deltaY > 0));
    }
    // 끝까지 올린 목록의 맨 위에서 아래로 당기면 절반으로 내려온다.
    let pull: { x: number; y: number } | null = null;
    function touch(event: TouchEvent) {
      const finger = event.touches[0];
      pull = live.current.step === 2 && !scrolled() && event.touches.length === 1 && !onHandle(event) && !inDialog(event)
        ? { x: finger.clientX, y: finger.clientY } : null;
    }
    function release(event: TouchEvent) {
      const from = pull, finger = event.changedTouches[0];
      pull = null;
      if (!from || scrolled()) return;
      const dy = finger.clientY - from.y;
      if (dy > 44 && dy > Math.abs(finger.clientX - from.x)) move(1);
    }
    const controller = new AbortController();
    const { signal } = controller;
    panel.addEventListener("pointerdown", down, { signal });
    panel.addEventListener("pointermove", track, { signal });
    panel.addEventListener("pointerup", up, { signal });
    panel.addEventListener("pointercancel", cancel, { signal });
    panel.addEventListener("lostpointercapture", event => { if (event.target === panel) cancel(event); }, { signal });
    panel.addEventListener("click", click, { capture: true, signal });
    panel.addEventListener("dragstart", event => event.preventDefault(), { signal });
    panel.addEventListener("wheel", roll, { passive: false, signal });
    panel.addEventListener("touchstart", touch, { passive: true, signal });
    panel.addEventListener("touchend", release, { passive: true, signal });
    return () => controller.abort();
  }, [sheet, list]);

  return dragging;
}
