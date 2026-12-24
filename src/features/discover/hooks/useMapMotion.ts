import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import type { View } from "../model/streetMap";

type Interpolate = (from: View, to: View, progress: number) => View;
type Update = SetStateAction<View>;
type Animation = { duration: number; easing: (t: number) => number; interpolate?: Interpolate };

const inputMotion = { duration: 230, easing: (t: number) => t * (2 - t) };

const interpolateLinearly: Interpolate = (from, to, t) => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
  zoom: from.zoom + (to.zoom - from.zoom) * t,
});
const resolve = (update: Update, current: View) => typeof update === "function" ? update(current) : update;
const sameView = (a: View, b: View) => a.x === b.x && a.y === b.y && a.zoom === b.zoom;
export function useMapMotion(initial: View, interpolate = interpolateLinearly) {
  const [view, renderView] = useState(initial);
  const [motion] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)"));
  const displayed = useRef(initial);
  const target = useRef(initial);
  const frame = useRef<number | null>(null);
  const direct = useRef(false);
  const [animating, setAnimating] = useState(false);

  const publish = useCallback((next: View) => {
    if (sameView(next, displayed.current)) return;
    displayed.current = next;
    renderView(next);
  }, []);
  const stop = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    direct.current = false;
  }, []);
  useEffect(() => stop, [stop]);

  const setView = useCallback((update: Update) => {
    stop();
    target.current = resolve(update, displayed.current);
    publish(target.current);
    setAnimating(false);
  }, [publish, stop]);

  function moveDirectly(update: Update) {
    if (motion?.matches !== false) return setView(update);
    if (!direct.current) {
      stop();
      target.current = displayed.current;
      direct.current = true;
      setAnimating(false);
    }
    target.current = resolve(update, target.current);
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      publish(target.current);
    });
  }

  const animateTo = useCallback((update: Update, animation: Animation = inputMotion, onArrival?: () => void) => {
    const destination = resolve(update, target.current);
    if (!onArrival && sameView(destination, target.current)) return;
    const from = displayed.current;
    if (motion?.matches !== false || sameView(destination, from)) {
      setView(destination);
      onArrival?.();
      return;
    }
    stop();
    target.current = destination;
    setAnimating(true);
    const start = performance.now();
    const interpolateFrame = animation.interpolate ?? interpolate;
    function step(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / animation.duration));
      if (t === 1) {
        frame.current = null;
        publish(destination);
        setAnimating(false);
        onArrival?.();
        return;
      }
      publish(interpolateFrame(from, destination, animation.easing(t)));
      frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }, [interpolate, motion, publish, setView, stop]);

  function interrupt() {
    if (direct.current) publish(target.current);
    stop();
    target.current = displayed.current;
    setAnimating(false);
  }

  return { view, setView, moveDirectly, animateTo, interrupt, animating };
}
