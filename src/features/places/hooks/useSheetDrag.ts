import { useRef, type HTMLAttributes, type PointerEvent } from "react";

type Drag = { id: number; x: number; y: number; scale: number; sheet: HTMLElement; handle: boolean };

export function useSheetDrag(close: () => void, expand?: () => void) {
  const start = useRef<Drag | null>(null);
  const moved = useRef(false);

  function reset(event: PointerEvent<HTMLElement>) {
    if (event.pointerId !== start.current?.id) return;
    start.current.sheet.style.removeProperty("--sheet-drag");
    start.current = null;
  }

  function distance(event: PointerEvent<HTMLElement>) {
    const drag = start.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = Math.abs(event.clientX - drag.x) / drag.scale;
    const dy = (event.clientY - drag.y) / drag.scale;
    if (Math.max(dx, Math.abs(dy)) > 8) moved.current = true;
    if (Math.abs(dy) <= dx || (dy > 0 && !drag.handle) || (dy < 0 && !expand)) return 0;
    return dy;
  }

  const sheetProps: HTMLAttributes<HTMLElement> = {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      const target = event.target as HTMLElement;
      // 가로 목록의 이미지와 간격에서 시작한 입력도 목록이 끝까지 받는다.
      if (target.closest(".horizontal-scroll")) return;
      const handle = target.closest<HTMLElement>(".tv-handle, [data-sheet-grip]");
      // 본문에서는 시안에 연결된 시트만 위로 펼친다. 태그, 링크와 버튼은 제외한다.
      if (!handle && (!expand || target.closest("a, button, .tv-badge"))) return;
      const sheet = event.currentTarget;
      moved.current = false;
      const scale = sheet.getBoundingClientRect().width / sheet.offsetWidth || 1;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, scale, sheet, handle: !!handle };
      (handle ?? sheet).setPointerCapture?.(event.pointerId);
    },
    onPointerMove(event) {
      const dy = distance(event);
      if (dy !== undefined) {
        const shift = Math.max(-48, Math.min(96, dy));
        event.currentTarget.style.setProperty("--sheet-drag", shift + "px");
      }
    },
    onPointerUp(event) {
      const dy = distance(event);
      reset(event);
      if (dy === undefined) return;
      if (dy >= 40) close();
      if (dy <= -40) expand?.();
    },
    onPointerCancel: reset,
    onLostPointerCapture: reset,
  };

  const handleProps: HTMLAttributes<HTMLButtonElement> = {
    onClick(event) {
      // 드래그 뒤에 합성된 클릭은 무시하고 키보드 활성화는 허용한다.
      if (event.detail === 0 || !moved.current) close();
    },
  };
  return { sheetProps, handleProps };
}
