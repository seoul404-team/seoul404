import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

const initial = { zoom: 1, x: 0, y: 0 };

// 기준 좌표를 지도 너비와 높이에 대한 비율로 관리해 화면 회전 시에도 중심을 유지합니다.
export function useMapView(horizontal?: { left: number; right: number }, start = initial) {
  const [moved, setView] = useState<typeof initial>();
  const view = moved ?? start;
  const panned = useRef(false);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const { zoom, x, y } = view;
  function move(nextX: number, nextY: number, scale = zoom) {
    const limit = (scale - 1) * 50;
    const minX = -limit - (horizontal?.left ?? 0) * scale;
    const maxX = limit + (horizontal?.right ?? 0) * scale;
    setView({
      zoom: scale,
      x: Math.min(maxX, Math.max(minX, nextX)),
      y: Math.min(limit, Math.max(-limit, nextY)),
    });
  }
  function resize(delta: number) {
    const scale = Math.min(3, Math.max(1, zoom + delta));
    move((x * scale) / zoom, (y * scale) / zoom, scale);
  }
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    panned.current = false;
    if ((!horizontal && zoom === 1) || e.button !== 0 || !e.isPrimary || e.target !== e.currentTarget)
      return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const pointer = drag.current;
    if (pointer?.id !== e.pointerId) return;
    if (!panned.current && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) < 5) return;
    panned.current = true;
    const { width, height } = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - pointer.x) / width;
    const dy = (e.clientY - pointer.y) / height;
    move(x + 100 * dx, y + 100 * dy);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "+" || e.key === "=") resize(0.5);
    else if (e.key === "-") resize(-0.5);
    else if ((horizontal || zoom > 1) && e.key === "ArrowLeft") move(x + 10, y);
    else if ((horizontal || zoom > 1) && e.key === "ArrowRight") move(x - 10, y);
    else if (zoom > 1 && e.key === "ArrowUp") move(x, y + 10);
    else if (zoom > 1 && e.key === "ArrowDown") move(x, y - 10);
    else return;
    e.preventDefault();
  }
  return {
    view,
    panned,
    reset: () => setView(undefined),
    style: { "--zoom": zoom, "--offset-x": x + "%", "--offset-y": y + "%" } as CSSProperties,
    controls: {
      onPointerDown,
      onPointerMove,
      onKeyDown,
      onDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
        if (e.target === e.currentTarget) resize(zoom === 3 ? -2 : 0.5);
      },
      onLostPointerCapture: () => {
        drag.current = null;
      },
    },
  };
}
