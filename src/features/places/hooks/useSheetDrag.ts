import { useRef, type HTMLAttributes, type PointerEvent } from "react";

type Drag = { id: number; x: number; y: number; scale: number; sheet: HTMLElement };

// 손잡이만 포인터를 잡는다. 본문의 스크롤과 이미지 링크는 브라우저에 맡긴다.
export function useSheetDrag(close: () => void): HTMLAttributes<HTMLButtonElement> {
  const start = useRef<Drag | null>(null);
  const moved = useRef(false);

  function reset(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerId !== start.current?.id) return;
    start.current.sheet.style.removeProperty("--sheet-drag");
    start.current = null;
  }

  function distance(event: PointerEvent<HTMLButtonElement>) {
    const drag = start.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = Math.abs(event.clientX - drag.x) / drag.scale;
    const dy = (event.clientY - drag.y) / drag.scale;
    if (Math.max(dx, Math.abs(dy)) > 8) moved.current = true;
    return dy > dx ? dy : 0;
  }

  return {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      const sheet = event.currentTarget.closest<HTMLElement>(".tv-sheet");
      if (!sheet) return;
      moved.current = false;
      const scale = sheet.getBoundingClientRect().width / sheet.offsetWidth || 1;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, scale, sheet };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove(event) {
      const dy = distance(event);
      if (dy !== undefined) start.current?.sheet.style.setProperty("--sheet-drag", Math.min(96, dy) + "px");
    },
    onPointerUp(event) {
      const dy = distance(event);
      reset(event);
      if (dy !== undefined && dy >= 40) close();
    },
    onPointerCancel: reset,
    onLostPointerCapture: reset,
    onClick(event) {
      // 드래그 뒤에 합성된 클릭은 무시하고 키보드 활성화는 허용한다.
      if (event.detail === 0 || !moved.current) close();
    },
  };
}
