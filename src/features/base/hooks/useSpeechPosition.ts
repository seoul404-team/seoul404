import { useLayoutEffect, useRef } from "react";
import { dimensions, stage } from "../model/room";

export function useSpeechPosition(x: number, y: number, speech?: string) {
  const ref = useRef<HTMLButtonElement>(null);
  const left = x > stage.width / 2;
  useLayoutEffect(() => {
    const bubble = ref.current;
    const room = bubble?.closest(".rm-stage");
    const pane = room?.closest("[data-room-scroll]");
    const page = pane?.parentElement;
    const stars = page?.querySelector('[data-tour="stars"]');
    const edit = page?.querySelector('[data-tour="customize"]');
    const dock = page?.querySelector('[data-tour="recovery"]');
    if (!bubble || !room || !pane || !stars || !edit || !dock) return;

    const position = () => {
      // 스크롤 및 축소가 적용된 화면 좌표를 방의 430px 기준 좌표로 환산한다.
      const rect = room.getBoundingClientRect();
      const scale = rect.width / stage.width;
      if (!scale) return;
      const tools = Math.max(stars.getBoundingClientRect().bottom, edit.getBoundingClientRect().bottom);
      const top = Math.ceil((tools - rect.top) / scale) + 6;
      const bottom = Math.floor((dock.getBoundingClientRect().top - rect.top) / scale) - 6;
      const above = y - 100;
      const side = above < top;
      bubble.toggleAttribute("data-side", side);
      const offset = side ? dimensions("포포")[0] / 2 + 8 : 30;
      bubble.style.left = left ? "auto" : x + offset + "px";
      bubble.style.right = left ? stage.width - x + offset + "px" : "auto";
      // 옆으로 옮기면 긴 대사가 두 줄이 될 수 있어 배치한 뒤 높이를 잰다.
      const height = bubble.offsetHeight;
      const preferred = side ? y - height / 2 : above;
      bubble.style.top = Math.max(top, Math.min(preferred, bottom - height)) + "px";
    };
    position();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(position);
    for (const el of [pane, room, stars, edit, dock, bubble]) observer?.observe(el);
    pane.addEventListener("scroll", position);
    return () => {
      observer?.disconnect();
      pane.removeEventListener("scroll", position);
    };
  }, [x, y, left, speech]);
  return { ref, left };
}
