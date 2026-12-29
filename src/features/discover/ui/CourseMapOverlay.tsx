import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import type { ReactNode } from "react";
import type { Place } from "../../places";
import type { CourseMapStop } from "../model/courseMap";
import { screenProjection, viewport, type View } from "../model/streetMap";
import styles from "./CourseMapOverlay.module.scss";

type Pin = { place: Place; number: number; label: string; style: { left: number; top: number }; className: string };
type Props = {
  view: View;
  size?: typeof viewport;
  stops: CourseMapStop[];
  separate?: boolean;
  // 걷는 순서가 없는 테마 코스는 번호만 찍고 선을 잇지 않는다.
  route?: boolean;
  pinBounds?: { top: number; bottom: number };
  renderPin: (pin: Pin) => ReactNode;
};

const offsets = [
  [0, 0], [0, -44], [0, 44], [-48, 0], [48, 0],
  [-32, -32], [32, -32], [-32, 32], [32, 32],
  [-48, -44], [48, -44], [-48, 44], [48, 44],
  [0, -88], [0, 88], [-96, 0], [96, 0],
];

// 4046:143656의 원형 번호와 점선은 겹침을 피한 번호 핀의 중심을 연결한다.
export function CourseMapOverlay({ view, size = viewport, stops, separate = false, route = true, pinBounds, renderPin }: Props) {
  const { tr } = useDiscoveryCopy();
  const toScreen = screenProjection(view, size);
  const pins = stops.map(stop => ({ ...stop, ...toScreen(stop.point) }));
  const placed: { left: number; top: number }[] = [];
  for (const { left, top } of pins) {
    const minTop = pinBounds?.top ?? 22;
    const maxTop = pinBounds?.bottom ?? size.height - 22;
    const visible = left >= 22 && left <= size.width - 22 && top >= minTop && top <= maxTop;
    const next = separate && visible && offsets.map(([dx, dy]) => ({
      left: left + dx,
      top: Math.max(minTop, Math.min(maxTop, top + dy)),
    })).find(p =>
      p.left >= 22 && p.left <= size.width - 22 && p.top >= minTop && p.top <= maxTop &&
      placed.every(other => Math.hypot(p.left - other.left, p.top - other.top) >= 44));
    placed.push(next || { left, top });
  }
  return <div className={styles.overlay} role="group" aria-label={tr(route ? "코스 방문 순서" : "코스 장소 위치")}>
    {route && <svg viewBox={`0 0 ${size.width} ${size.height}`} className={styles.line} aria-hidden="true">
      {pins.slice(1).map((pin, i) => {
        if (pin.number !== pins[i].number + 1) return null;
        const from = placed[i];
        const to = placed[i + 1];
        return <line key={pin.place.id}
          x1={from.left} y1={from.top} x2={to.left} y2={to.top} />;
      })}
    </svg>}
    {pins.map(({ place, number }, i) => renderPin({
      place, number, label: `${number}. ${tr(place.name)}`, style: placed[i], className: styles.pin,
    }))}
  </div>;
}
