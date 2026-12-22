import { useRef, type ComponentPropsWithoutRef, type PointerEvent } from "react";
import "./horizontalScroll.scss";

type Props = ComponentPropsWithoutRef<"div"> & { as?: "div" | "nav" };
type Drag = { id: number; x: number; y: number; left: number; scale: number; moving: boolean };

// 모바일/트랙패드는 브라우저의 네이티브 가로 스크롤을 사용한다.
// 데스크톱에서는 클릭과 드래그를 구분해 링크와 필터를 그대로 조작할 수 있게 한다.
export function HorizontalScroll({ as: Tag = "div", className, children, ...props }: Props) {
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  function stop(event: PointerEvent<HTMLElement>) {
    if (drag.current?.id !== event.pointerId) return;
    suppressClick.current = drag.current.moving;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  return (
    <Tag
      {...props}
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
