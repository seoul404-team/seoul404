import { useEffect, useRef, type ComponentPropsWithoutRef, type PointerEvent } from "react";
import "./horizontalScroll.scss";

type Props = ComponentPropsWithoutRef<"div"> & { as?: "div" | "nav"; wheel?: boolean | "gesture" };
type Drag = { id: number; x: number; y: number; left: number; scale: number; moving: boolean };

// 모바일/트랙패드는 브라우저의 네이티브 가로 스크롤을 사용한다.
// 데스크톱에서는 클릭과 드래그를 구분해 링크와 필터를 그대로 조작할 수 있게 한다.
export function HorizontalScroll({ as: Tag = "div", className, children, wheel, ...props }: Props) {
  const strip = useRef<HTMLElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const element = strip.current;
    if (!wheel || !element) return;
    const el = element;
    const parent = wheel === "gesture" ? el.parentElement : null;
    const motion = parent && window.matchMedia("(prefers-reduced-motion: no-preference)");
    let frame: number | undefined;
    let target = 0;
    let lastTime = 0;
    let pageWheel: WheelEvent | undefined;

    function stopMotion() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
    }
    function advance(time: number) {
      const remaining = target - el.scrollLeft;
      if (Math.abs(remaining) <= 2 || !motion?.matches) {
        el.scrollLeft = target;
        frame = undefined;
        return;
      }
      const elapsed = Math.max(0, time - lastTime);
      lastTime = time;
      el.scrollLeft += remaining * (1 - Math.exp(-elapsed / 48));
      frame = requestAnimationFrame(advance);
    }

    function trackPageWheel(event: WheelEvent) {
      if (event.target instanceof Node && !el.contains(event.target) && event.deltaY) pageWheel = event;
    }
    function scroll(event: WheelEvent) {
      if (event.ctrlKey || event.shiftKey || event.deltaX) {
        stopMotion();
        return;
      }
      if (!event.deltaY) return;
      // 목록을 스크롤하다 카드가 커서 아래로 들어와도 같은 휠 동작은 목록에 남긴다.
      if (pageWheel && event.timeStamp - pageWheel.timeStamp < 200 &&
        event.clientX === pageWheel.clientX && event.clientY === pageWheel.clientY &&
        Math.sign(event.deltaY) === Math.sign(pageWheel.deltaY)) {
        pageWheel = event;
        return;
      }
      pageWheel = undefined;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el.clientWidth : 1;
      const distance = event.deltaY * unit;
      const current = el.scrollLeft;
      if (!motion?.matches) {
        stopMotion();
        el.scrollLeft += distance;
        if (el.scrollLeft !== current) event.preventDefault();
        else if (parent) pageWheel = event;
        return;
      }
      const base = frame !== undefined && (target - current) * distance > 0 ? target : current;
      const limit = el.scrollWidth - el.clientWidth;
      target = Math.max(0, Math.min(limit, base + distance));
      // 목표가 끝에 있더라도 카드가 실제로 도착할 때까지 가로 입력을 유지한다.
      if (target === current) {
        pageWheel = event;
        return;
      }
      if (frame === undefined) {
        lastTime = performance.now();
        frame = requestAnimationFrame(advance);
      }
      event.preventDefault();
    }
    parent?.addEventListener("wheel", trackPageWheel, { passive: true, capture: true });
    el.addEventListener("wheel", scroll, { passive: false });
    if (motion) el.addEventListener("pointerdown", stopMotion);
    return () => {
      stopMotion();
      parent?.removeEventListener("wheel", trackPageWheel, true);
      el.removeEventListener("wheel", scroll);
      if (motion) el.removeEventListener("pointerdown", stopMotion);
    };
  }, [wheel, Tag]);

  function stop(event: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== event.pointerId) return;
    suppressClick.current = drag.current.moving;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  return (
    <Tag
      {...props}
      ref={element => { strip.current = element; }}
      className={["horizontal-scroll", className].filter(Boolean).join(" ")}
      onPointerDown={(event) => {
        suppressClick.current = false;
        const el = event.currentTarget;
        if (event.pointerType !== "mouse" || event.button !== 0 || el.scrollWidth <= el.clientWidth) return;
        drag.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          left: el.scrollLeft,
          scale: el.getBoundingClientRect().width / el.offsetWidth || 1,
          moving: false,
        };
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (!current || event.pointerId !== current.id) return;
        const dx = event.clientX - current.x;
        const dy = event.clientY - current.y;
        if (!current.moving) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
          if (Math.abs(dy) >= Math.abs(dx)) {
            drag.current = null;
            return;
          }
          current.moving = true;
          event.currentTarget.dataset.dragging = "true";
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }
        event.preventDefault();
        event.currentTarget.scrollLeft = current.left - dx / current.scale;
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onPointerLeave={() => {
        if (!drag.current?.moving) drag.current = null;
      }}
      onClickCapture={(event) => {
        if (suppressClick.current && event.detail !== 0) {
          event.preventDefault();
          event.stopPropagation();
        }
        suppressClick.current = false;
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      {children}
    </Tag>
  );
}
