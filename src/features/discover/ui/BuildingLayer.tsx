import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import { renderBuildings } from "../model/buildingRenderer";
import { buildingTiles } from "../model/buildings";
import { coversView, shiftTransform } from "../model/mapShift";
import type { MapPaintSize, View } from "../model/streetMap";

// 화면 둘레로 더 그려 두는 폭. 새 그림을 기다리는 동안 지도를 옮겨도 가장자리가 비지 않게 한다.
const margin = 96;
// 남은 폭이 이보다 좁아지면 미리 새로 그린다.
const spare = 72;
// 움직임이 멈춘 뒤 또렷하게 다시 그리기까지의 시간.
const settle = 120;

export function BuildingLayer({ view, size: screen }: { view: View; size: MapPaintSize }) {
  const { width, height, extraBottom = 0 } = screen;
  const size = useMemo(() => ({ width, height, extraBottom, margin }), [width, height, extraBottom]);
  const ref = useRef<HTMLCanvasElement>(null);
  const drawn = useRef<{ view: View; size: MapPaintSize }>(undefined);
  const cancel = useRef<() => void>(undefined);
  const keys = buildingTiles(view, size).join(" ");
  const visible = !!keys;

  // 그려 둔 그림을 지금 땅에 맞춰 옮긴다. 칠하는 일보다 훨씬 가벼워 움직이는 내내 부른다.
  const place = useEffectEvent(() => {
    const canvas = ref.current, last = drawn.current;
    if (canvas && last) canvas.style.transform = last.view === view ? "" : shiftTransform(last.view, view, last.size);
  });
  const fits = useEffectEvent((room: number) => drawn.current?.size === size && coversView(drawn.current.view, view, size, room));
  const paint = useEffectEvent(() => {
    if (!visible) return;
    cancel.current?.();
    const request = { view, size, ratio: Math.min(2, window.devicePixelRatio || 1) };
    cancel.current = renderBuildings(request, (draw, done) => {
      const canvas = ref.current;
      if (!canvas) return;
      draw(canvas);
      drawn.current = request;
      if (done) cancel.current = undefined;
      place();
      // 그리는 사이에 더 멀리 움직였으면 이어서 그린다.
      if (done && !fits(spare)) paint();
    });
  });

  useLayoutEffect(() => {
    place();
    if (drawn.current?.view === view && drawn.current.size === size) return;
    // 이미 그리는 중이면 끝난 뒤에 지금 위치를 다시 확인한다.
    if (!fits(spare) && !cancel.current) paint();
    const timer = setTimeout(paint, settle);
    return () => clearTimeout(timer);
  }, [view, size]);
  // 건물이 안 보이는 배율로 나가면 그려 둔 그림을 버린다.
  useEffect(() => () => {
    cancel.current?.();
    cancel.current = drawn.current = undefined;
  }, [visible]);

  if (!visible) return null;
  return <canvas aria-hidden="true" ref={ref} data-buildings={keys} width={1} height={1}
    style={{ position: "absolute", left: -margin, top: -margin, width: width + 2 * margin, height: height + extraBottom + 2 * margin,
      pointerEvents: "none", transformOrigin: `${margin + width / 2}px ${margin + height / 2}px` }} />;
}
