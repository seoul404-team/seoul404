import { useRef, useState, type HTMLAttributes, type PointerEvent } from "react";

type Drag = { id: number; x: number; y: number; scale: number; sheet: HTMLElement; grip: boolean; anywhere: boolean; strip: boolean; captured?: boolean };

// 추천 시트처럼 접힘 → 중간 → 전체 순서로 순환한다. 다른 장소는 중간에서 시작한다.
export function usePlaceSheet(placeId?: string) {
  const [id, setId] = useState(placeId);
  const [step, setStep] = useState<0 | 1 | 2>(1);
  if (id !== placeId) {
    setId(placeId);
    setStep(1);
  }
  return { step, cycle: () => setStep(value => value === 2 ? 0 : value === 0 ? 1 : 2) };
}

// canPull은 펼칠 단계가 없는 시트에서도 손잡이 밖을 잡아 내릴 수 있는지 알려 준다.
export function useSheetDrag(close: () => void, expand?: () => void, tap = close, canPull?: (event: PointerEvent<HTMLElement>) => boolean) {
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
    if (Math.abs(dy) <= dx || (dy > 0 && !drag.grip && !drag.anywhere) || (dy < 0 && !expand)) return 0;
    return dy;
  }

  const sheetProps: HTMLAttributes<HTMLElement> = {
    onPointerDown(event) {
      if (!event.isPrimary || event.button !== 0) return;
      const target = event.target as HTMLElement;
      const handle = target.closest<HTMLElement>(".tv-handle, [data-sheet-grip]");
      // 펼칠 수 있는 시트는 사진과 버튼을 포함해 어디를 잡아도 끌 수 있다.
      moved.current = false;
      const anywhere = !!expand || !!canPull?.(event);
      if (!handle && !anywhere) return;
      const sheet = event.currentTarget;
      const scale = sheet.getBoundingClientRect().width / sheet.offsetWidth || 1;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, scale, sheet, grip: !!handle, anywhere, strip: !!target.closest(".horizontal-scroll") };
      // 버튼과 사진은 눌렀을 때의 클릭이 남도록, 끌기로 확인된 뒤에 포인터를 잡는다.
      handle?.setPointerCapture?.(event.pointerId);
    },
    onPointerMove(event) {
      const drag = start.current;
      const dy = distance(event);
      if (!drag || dy === undefined || !moved.current) return;
      // 사진 목록은 처음 움직인 방향으로 가로 넘기기와 시트 끌기를 가른다.
      if (drag.strip && !drag.captured && !dy) return reset(event);
      if (dy && !drag.grip && !drag.captured) {
        drag.captured = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }
      const shift = Math.max(expand ? -360 : -48, Math.min(96, dy));
      event.currentTarget.style.setProperty("--sheet-drag", shift + "px");
    },
    onPointerUp(event) {
      const dy = distance(event);
      reset(event);
      if (dy === undefined) return;
      if (dy >= 40) close();
      if (dy <= -40) expand?.();
    },
    onPointerCancel: reset,
    onLostPointerCapture(event) {
      if (event.target === event.currentTarget || !start.current?.captured) reset(event);
    },
    onDragStart: event => event.preventDefault(),
    onClickCapture(event) {
      // 끌고 난 뒤 손을 뗀 자리의 버튼이나 링크가 눌리지 않게 한다.
      if (event.detail === 0 || !moved.current) return;
      moved.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  const handleProps: HTMLAttributes<HTMLButtonElement> = {
    onClick(event) {
      // 드래그 뒤에 합성된 클릭은 무시하고 키보드 활성화는 허용한다.
      if (event.detail === 0 || !moved.current) tap();
    },
  };
  return { sheetProps, handleProps };
}
