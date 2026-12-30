import { useEffect, useState } from "react";
import { beats, frameTime } from "../model/stampBoard";

// play일 때만 from초부터 흐르고, 다시 보거나 움직임을 줄인 기기에서는 끝난 상태로 시작한다.
export function useStampTime(play: boolean, from = 0, end = beats.end) {
  const [moving] = useState(() => play && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === false);
  const [time, setTime] = useState(moving ? from : end);
  const playing = time < end;
  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    const timer = window.setInterval(() => {
      setTime((now) => (now >= end ? now : Math.min(end, from + (performance.now() - start) / 1000)));
    }, frameTime);
    return () => clearInterval(timer);
  }, [playing, from, end]);
  return { time, moving, playing, skip: () => setTime(end) };
}
