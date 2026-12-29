import { useEffect, useRef } from "react";
import { createMapMotion, mapHeight } from "../model/mapMotion";
import { popoSheet } from "../../../shared/assets/popo";

async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

// 원화 위에 움직이는 도트 층을 겹친다. '동작 줄이기'를 켜면 원화만 보인다.
export function MapScenery({ night, color }: { night: boolean; color: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const time = night ? "night" : "day";
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== false) return;
    let frame = 0, last = 0, stopped = false;
    async function start() {
      const [map, motion, popo] = await Promise.all([
        load(`/v8/explore/map-${time}.webp`),
        load(`/v8/explore/motion-${time}.webp`),
        load(popoSheet(color)),
      ]);
      const layer = canvas.current;
      const view = layer?.closest(".ga-scroll");
      if (stopped || !layer || !view) return;
      const draw = createMapMotion(layer, { map, motion, popo }, time === "night");
      if (!draw) return;
      const step = (now: number) => {
        frame = requestAnimationFrame(step);
        if (now - last < 95 || !layer.offsetHeight) return;
        last = now;
        const dots = mapHeight / layer.offsetHeight;
        draw(Math.floor(view.scrollTop * dots), Math.ceil((view.scrollTop + view.clientHeight) * dots));
      };
      frame = requestAnimationFrame(step);
    }
    // 그림을 불러오지 못하면 움직임 없이 원화만 남긴다.
    start().catch(() => {});
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [time, color]);
  return (
    <>
      <img className="ga-scenery" src={`/v8/explore/map-${time}.webp`} alt="" />
      <canvas className="ga-scenery" ref={canvas} aria-hidden="true" />
    </>
  );
}
