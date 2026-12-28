import { useCallback, useEffect, useEffectEvent, useRef, type KeyboardEvent, type PointerEvent, type MouseEvent, type SetStateAction } from "react";
import { interpolateMapView, move, project, zoomAt, type Coordinates, type Pixel, type View } from "../model/streetMap";
import { useMapSize } from "./useMapSize";
import { inputMotion, useMapMotion } from "./useMapMotion";
import { mapCamera } from "../model/mapCamera";

const panMotion = { duration: 520, easing: (t: number) => t * t * (3 - 2 * t) };

function offset(element: HTMLDivElement, { clientX, clientY }: { clientX: number; clientY: number }) {
  const rect = element.getBoundingClientRect();
  return {
    x: rect.width ? ((clientX - rect.left) / rect.width - 0.5) * (element.clientWidth || rect.width) : 0,
    y: rect.height ? ((clientY - rect.top) / rect.height - 0.5) * (element.clientHeight || rect.height) : 0,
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
  const { ref: mapRef, size } = useMapSize();
  const interpolate = useCallback((from: View, to: View, t: number) => interpolateMapView(from, to, t, false, size), [size]);
  const { view, setView, animateTo, moveDirectly, interrupt, animating } = useMapMotion(initial, interpolate);
  const pointers = useRef(new Map<number, Pixel>());
  const lastPointer = useRef<{ clientX: number; clientY: number }>(undefined);
  const span = useRef(0);
  const panned = useRef(false);
  const focusOn = useCallback((update: SetStateAction<View>) => animateTo(update, {
    ...panMotion,
    interpolate: (from, to, t) => interpolateMapView(from, to, t, true, size),
  }), [animateTo, size]);
  const panTo = useCallback((point: Coordinates) => {
    animateTo(project(point, view.zoom), panMotion);
  }, [animateTo, view.zoom]);
  function zoom(delta: number, anchor?: Pixel) {
    onManualMove?.();
    animateTo(prev => zoomAt(prev, delta, anchor, size), {
      ...inputMotion,
      // 기울기가 바뀌는 중간 프레임에서도 포인터 아래의 지점을 고정한다.
      interpolate: (from, to, t) => zoomAt(from, (to.zoom - from.zoom) * t, anchor, size),
    });
  }
  const zoomFromGesture = useEffectEvent(zoom);

  useEffect(() => {
    const element = mapRef.current;
    if (!element) return;
    const map = element;
    let ctrlWheelAt = -Infinity;
    let safariPinch = false;
    let gestureScale = 1;
    let gestureAnchor: Pixel | undefined;

    function wheel(event: WheelEvent) {
      if (map.hasAttribute("inert") || event.defaultPrevented || event.metaKey || !event.deltaY) return;
      // Chromium 계열의 터치패드 핀치는 Ctrl이 설정된 wheel로 들어온다.
      // 확대 단계를 건너뛰는 이벤트에서도 페이지 확대를 막아야 한다.
      event.preventDefault();
      if (safariPinch) return;
      const anchor = offset(map, event);
      if (event.ctrlKey) {
        if (event.timeStamp - ctrlWheelAt < 150) return;
        ctrlWheelAt = event.timeStamp;
        zoomFromGesture(-Math.sign(event.deltaY), anchor);
        return;
      }
      // 마우스 휠과 터치패드 스크롤을 모두 가리킨 지점의 확대율로 변환한다.
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 3 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? 1 : 100;
      zoomFromGesture(Math.max(-1, Math.min(1, -event.deltaY / unit)), anchor);
    }

    function startGesture(event: Event) {
      if (map.hasAttribute("inert")) return;
      event.preventDefault();
      safariPinch = pointers.current.size < 2;
      if (!safariPinch) return;
      const point = event as Event & { clientX: number; clientY: number };
      const cursor = Number.isFinite(point.clientX) && Number.isFinite(point.clientY) ? point : lastPointer.current;
      gestureAnchor = cursor && offset(map, cursor);
      gestureScale = 1;
    }

    function changeGesture(event: Event) {
      if (map.hasAttribute("inert")) return;
      event.preventDefault();
      if (!safariPinch || pointers.current.size > 1) return;
      const { scale } = event as Event & { scale: number };
      if (!Number.isFinite(scale) || scale <= 0) return;
      const ratio = scale / gestureScale;
      const delta = ratio >= 1.25 ? 1 : ratio <= 0.8 ? -1 : 0;
      if (!delta) return;
      gestureScale = scale;
      zoomFromGesture(delta, gestureAnchor);
    }

    function endGesture(event: Event) {
      if (!map.hasAttribute("inert")) event.preventDefault();
      safariPinch = false;
    }

    map.addEventListener("wheel", wheel, { passive: false });
    // macOS Safari는 터치패드의 핀치를 별도 이벤트로 전달한다.
    map.addEventListener("gesturestart", startGesture, { passive: false });
    map.addEventListener("gesturechange", changeGesture, { passive: false });
    map.addEventListener("gestureend", endGesture, { passive: false });
    return () => {
      map.removeEventListener("wheel", wheel);
      map.removeEventListener("gesturestart", startGesture);
      map.removeEventListener("gesturechange", changeGesture);
      map.removeEventListener("gestureend", endGesture);
    };
  }, []);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || pointers.current.size >= 2 || event.target !== event.currentTarget) return;
    interrupt();
    panned.current = pointers.current.size > 0;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, offset(event.currentTarget, event));
    span.current = gesture(pointers.current).span;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    if (event.pointerType === "mouse") lastPointer.current = { clientX: event.clientX, clientY: event.clientY };
    if (!active.has(event.pointerId)) return;
    const prev = gesture(active);
    active.set(event.pointerId, offset(event.currentTarget, event));
    const next = gesture(active);
    if (next.x === prev.x && next.y === prev.y && next.span === prev.span) return;
    panned.current = true;
    onManualMove?.();
    const ratio = span.current ? next.span / span.current : 1;
    const delta = ratio > 1.6 ? 1 : ratio < 0.625 ? -1 : 0;
    if (delta) span.current = next.span;
    moveDirectly((view) => {
      const camera = mapCamera(view.zoom, size);
      const before = camera.ground(prev);
      const after = camera.ground(next);
      const moved = move(view, before.x - after.x, before.y - after.y, size);
      return delta ? zoomAt(moved, delta, next, size) : moved;
    });
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    span.current = 0;
    if (!pointers.current.size) interrupt();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) onManualMove?.();
    if (key === "+" || key === "=") zoom(1);
    else if (key === "-") zoom(-1);
    else if (key.startsWith("Arrow")) {
      const x = key === "ArrowLeft" ? -80 : key === "ArrowRight" ? 80 : 0;
      const y = key === "ArrowUp" ? -80 : key === "ArrowDown" ? 80 : 0;
      animateTo(prev => {
        const ground = mapCamera(prev.zoom, size).ground({ x, y });
        return move(prev, ground.x, ground.y, size);
      });
    }
    else return;
    event.preventDefault();
  }

  return {
    view, size, setView, focusOn, panTo, zoom, panned, animating,
    controls: {
      ref: mapRef,
      onPointerDown, onPointerMove, onKeyDown, onPointerUp: release,
      onPointerCancel: release, onLostPointerCapture: release,
      onDoubleClick(event: MouseEvent<HTMLDivElement>) {
        if (event.target === event.currentTarget) zoom(1, offset(event.currentTarget, event));
      },
    },
  };
}
