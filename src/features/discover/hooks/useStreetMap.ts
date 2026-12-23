import { useRef, useState, type KeyboardEvent, type PointerEvent, type MouseEvent, type WheelEvent } from "react";
import { move, viewport, zoomAt, type Pixel, type View } from "../model/streetMap";

// 앱 프레임은 CSS zoom으로 축소되므로 포인터도 430px 기준 좌표로 바꾼다.
function offset(event: MouseEvent<HTMLDivElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: rect.width ? ((event.clientX - rect.left) / rect.width - 0.5) * viewport.width : 0,
    y: rect.height ? ((event.clientY - rect.top) / rect.height - 0.5) * viewport.height : 0,
  };
}

function gesture(pointers: Map<number, Pixel>) {
  const [a, b = a] = pointers.values();
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    span: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

export function useStreetMap(initial: View, onManualMove?: () => void) {
  const [view, setView] = useState(initial);
  const pointers = useRef(new Map<number, Pixel>());
  const span = useRef(0);
  const panned = useRef(false);
  const wheelAt = useRef(-Infinity);
  function zoom(delta: number, anchor?: Pixel) {
    onManualMove?.();
    setView((prev) => zoomAt(prev, delta, anchor));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pointers.current.size >= 2 || event.target !== event.currentTarget) return;
    panned.current = pointers.current.size > 0;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, offset(event));
    span.current = gesture(pointers.current).span;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    if (!active.has(event.pointerId)) return;
    const prev = gesture(active);
    active.set(event.pointerId, offset(event));
    const next = gesture(active);
    if (next.x === prev.x && next.y === prev.y && next.span === prev.span) return;
    panned.current = true;
    onManualMove?.();
    const ratio = span.current ? next.span / span.current : 1;
    const delta = ratio > 1.6 ? 1 : ratio < 0.625 ? -1 : 0;
    if (delta) span.current = next.span;
    setView((view) => {
      const moved = move(view, prev.x - next.x, prev.y - next.y);
      return delta ? zoomAt(moved, delta, next) : moved;
    });
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (pointers.current.delete(event.pointerId)) span.current = 0;
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) onManualMove?.();
    if (key === "+" || key === "=") zoom(1);
    else if (key === "-") zoom(-1);
    else if (key === "ArrowLeft") setView((prev) => move(prev, -80, 0));
    else if (key === "ArrowRight") setView((prev) => move(prev, 80, 0));
    else if (key === "ArrowUp") setView((prev) => move(prev, 0, -80));
    else if (key === "ArrowDown") setView((prev) => move(prev, 0, 80));
    else return;
    event.preventDefault();
  }

  return {
    view, setView, zoom, panned,
    controls: {
      onPointerDown, onPointerMove, onKeyDown, onPointerUp: release,
      onPointerCancel: release, onLostPointerCapture: release,
      onWheel(event: WheelEvent<HTMLDivElement>) {
        if (event.ctrlKey || event.metaKey || !event.deltaY || event.timeStamp - wheelAt.current < 150) return;
        wheelAt.current = event.timeStamp;
        zoom(event.deltaY < 0 ? 1 : -1, offset(event));
      },
      onDoubleClick(event: MouseEvent<HTMLDivElement>) {
        if (event.target === event.currentTarget) zoom(1, offset(event));
      },
    },
  };
}
