import { useRef, useState, type KeyboardEvent, type PointerEvent, type MouseEvent } from "react";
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

export function useStreetMap(initial: View) {
  const [view, setView] = useState(initial);
  const pointers = useRef(new Map<number, Pixel>());
  const span = useRef(0);
  function zoom(delta: number, anchor?: Pixel) {
    setView((prev) => zoomAt(prev, delta, anchor));
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pointers.current.size >= 2 || event.target !== event.currentTarget) return;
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
    view, setView, zoom,
    controls: {
      onPointerDown, onPointerMove, onKeyDown, onPointerUp: release,
      onPointerCancel: release, onLostPointerCapture: release,
      onDoubleClick(event: MouseEvent<HTMLDivElement>) {
        if (event.target === event.currentTarget) zoom(1, offset(event));
      },
    },
  };
}
