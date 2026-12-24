import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import type { ReactNode } from "react";
import type { Place } from "../../places";
import type { CourseMapStop } from "../model/courseMap";
import { screenPoint, viewport, type View } from "../model/streetMap";
import styles from "./CourseMapOverlay.module.scss";

type Pin = { place: Place; number: number; label: string; style: { left: number; top: number }; className: string };
type Props = {
  view: View;
  size?: typeof viewport;
  stops: CourseMapStop[];
  separate?: boolean;
  pinBounds?: { top: number; bottom: number };
  renderPin: (pin: Pin) => ReactNode;
};

const offsets = [[0, 0], [0, -40], [0, 40], [-48, 0], [48, 0], [-30, -30], [30, -30], [-30, 30], [30, 30]];

// 4046:143656의 원형 번호와 점선은 실제 장소 좌표를 따라 이동한다.
export function CourseMapOverlay({ view, size = viewport, stops, separate = false, pinBounds, renderPin }: Props) {
  const { tr } = useDiscoveryCopy();
  const pins = stops.map(stop => ({ ...stop, ...screenPoint(view, stop.point, size) }));
  const placed: { left: number; top: number }[] = [];
  for (const { left, top } of pins) {
    const minTop = pinBounds?.top ?? 22;
    const maxTop = pinBounds?.bottom ?? size.height - 22;
    const visible = left >= 22 && left <= size.width - 22 && top >= minTop && top <= maxTop;
    const next = separate && visible && offsets.map(([dx, dy]) => ({ left: left + dx, top: top + dy })).find(p =>
      p.left >= 22 && p.left <= size.width - 22 && p.top >= minTop && p.top <= maxTop &&
      placed.every(other => Math.hypot(p.left - other.left, p.top - other.top) >= 44));
    placed.push(next || { left, top });
  }
  return <div className={styles.overlay} role="group" aria-label={tr("코스 방문 순서")}>
    <svg viewBox={`0 0 ${size.width} ${size.height}`} className={styles.line} aria-hidden="true">
      {pins.slice(1).map((pin, i) => {
        const previous = pins[i];
        return pin.number === previous.number + 1 && <line key={pin.place.id}
          x1={previous.left} y1={previous.top} x2={pin.left} y2={pin.top} />;
      })}
      {pins.map((pin, i) => {
        const label = placed[i];
        return (pin.left !== label.left || pin.top !== label.top) && <g key={pin.place.id} className={styles.leader}>
          <line x1={pin.left} y1={pin.top} x2={label.left} y2={label.top} />
          <circle cx={pin.left} cy={pin.top} r={2.5} />
        </g>;
      })}
    </svg>
    {pins.map(({ place, number }, i) => renderPin({
      place, number, label: `${number}. ${tr(place.name)}`, style: placed[i], className: styles.pin,
    }))}
  </div>;
}
