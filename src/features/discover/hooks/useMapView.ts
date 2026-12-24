import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useMapHistory } from "./useMapHistory";
import { useMapMotion } from "./useMapMotion";

const initial = { zoom: 1, x: 0, y: 0 };

// 기준 좌표를 지도 너비와 높이에 대한 비율로 관리해 화면 회전 시에도 중심을 유지합니다.
export function useMapView(horizontal?: { left: number; right: number }, start = initial) {
  const { restored, remember } = useMapHistory();
  const camera = useMapMotion(restored?.view ?? start);
  const [moved, setMoved] = useState(!!restored);
  const view = moved ? camera.view : start;
  const panned = useRef(false);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const { zoom, x, y } = view;

  useLayoutEffect(() => remember({ view }), [remember, view]);

  function bounds(nextX: number, nextY: number, scale: number) {
    const limit = (scale - 1) * 50;
    const minX = -limit - (horizontal?.left ?? 0) * scale;
    const maxX = limit + (horizontal?.right ?? 0) * scale;
    return {
      zoom: scale,
      x: Math.min(maxX, Math.max(minX, nextX)),
      y: Math.min(limit, Math.max(-limit, nextY)),
    };
  }
  function takeControl() {
    if (moved) return;
    camera.setView(start);
    setMoved(true);
  }
  function move(dx: number, dy: number, smooth = false) {
    takeControl();
    const apply = smooth ? camera.animateTo : camera.moveDirectly;
    apply(prev => bounds(prev.x + dx, prev.y + dy, prev.zoom));
  }
  function resize(delta: number) {
    takeControl();
    camera.animateTo(prev => {
      const scale = Math.min(3, Math.max(1, prev.zoom + delta));
      return bounds((prev.x * scale) / prev.zoom, (prev.y * scale) / prev.zoom, scale);
    });
  }
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    panned.current = false;
    if ((!horizontal && zoom === 1) || e.button !== 0 || !e.isPrimary || e.target !== e.currentTarget)
      return;
    camera.interrupt();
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
    move(100 * dx, 100 * dy);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "+" || e.key === "=") resize(0.5);
    else if (e.key === "-") resize(-0.5);
    else if ((horizontal || zoom > 1) && e.key === "ArrowLeft") move(10, 0, true);
    else if ((horizontal || zoom > 1) && e.key === "ArrowRight") move(-10, 0, true);
    else if (zoom > 1 && e.key === "ArrowUp") move(0, 10, true);
    else if (zoom > 1 && e.key === "ArrowDown") move(0, -10, true);
    else return;
    e.preventDefault();
  }
  return {
    view,
    panned,
    reset: () => { camera.setView(start); setMoved(false); },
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
        camera.interrupt();
      },
    },
  };
}
