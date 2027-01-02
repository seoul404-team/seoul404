import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { popoColors, popoSheet } from "../../../shared/assets/popo";
import { pitch } from "../model/mapCamera";
import { screenHeading, watchHeading } from "../model/heading";
import type { PopoHandoff } from "../model/popoHandoff";
import styles from "./LocationPopo.module.scss";

// 서울 전체가 보이면 절반 크기로 줄여 동네를 가리지 않고, 거리까지 확대하면 원래 크기로 키운다.
export const locationPopoScale = (zoom: number) => Math.min(1, Math.max(0.5, 0.5 + (zoom - 13) / 4));

// 라임 빛은 밝은 지도와 라임색 남산에 묻히므로 더 진한 초록빛 라임으로 비춘다.
const isLime = (color: number) => (popoColors[color] ?? popoColors[0]).glow === "#d4fc4f";
export const beamColor = (color: number) => isLime(color) ? "#72d400" : popoColors[color].glow;
// 흰 버튼 위의 아이콘은 포포색을 그대로 쓰고, 흰 바탕에 묻히는 라임만 진하게 한다.
export const locateColor = (color: number) => {
  const { chip, glow } = popoColors[color] ?? popoColors[0];
  return chip === glow ? beamColor(color) : chip;
};

// 점이 정확한 위치이고 포포는 점 위에 앉는다. 그림 가운데에서 점까지의 거리다.
const seat = 36;

// 시트 위를 걷던 포포가 떠난 자리에서 내 위치까지 뛰어와 앉는다. looking이면 기기가 향한 쪽으로 눈을 굴린다.
export function LocationPopo({ color, zoom, area, from, handoff, arriving, arrive, looking, lost }: {
  color: number; zoom: number; area: number; from: { x: number; y: number }; handoff: RefObject<PopoHandoff>;
  arriving: boolean; arrive: () => void; looking: boolean; lost: () => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [start, setStart] = useState(0);
  useLayoutEffect(() => {
    setStart(handoff.current.walked);
    handoff.current.walked = 0;
  }, [handoff]);
  const leave = useEffectEvent(() => {
    handoff.current.left = { x: -from.x, y: -from.y - seat * locationPopoScale(zoom), scale: locationPopoScale(zoom), at: performance.now() };
  });
  useLayoutEffect(() => () => leave(), []);
  const fail = useEffectEvent(lost);
  useEffect(() => {
    const popo = ref.current;
    if (!looking || !popo) return;
    let angle: number | undefined;
    // 방향은 1초에 수십 번 바뀐다. 지도를 다시 그리지 않도록 눈과 빛만 직접 돌린다.
    const stop = watchHeading(heading => {
      const next = screenHeading(heading, angle);
      if (angle !== undefined && Math.abs(next - angle) < 2) return;
      angle = next;
      const radians = angle * Math.PI / 180;
      popo.style.setProperty("--turn", angle + "deg");
      popo.style.setProperty("--look-x", Math.sin(radians) * 2 + "px");
      popo.style.setProperty("--look-y", -Math.cos(radians) * 2 + "px");
      popo.dataset.turned = "true";
    }, () => fail());
    return () => {
      stop();
      delete popo.dataset.turned;
    };
  }, [looking]);
  const src = popoSheet(color);
  const scale = locationPopoScale(zoom);
  // 정확도 원이 너무 작으면 위치가 눈에 띄지 않으므로 최소 크기를 둔다.
  const circle = { width: Math.max(area, 120 * scale), height: Math.max(area, 120 * scale) };
  return <span ref={ref} className={styles.location}
    style={{ "--beam": beamColor(color), "--beam-opacity": isLime(color) ? 0.85 : 0.55, "--popo-scale": scale, "--tilt": Math.cos(pitch(zoom) * Math.PI / 180), "--from-x": from.x + start + "px", "--from-y": from.y + seat + "px" } as CSSProperties}>
    <b className={styles.area} style={circle} /><b className={styles.wave} style={circle} />
    <b className={styles.beam}><b /></b>
    <b className={styles.dot} />
    <span className={styles.popo} data-arriving={arriving || undefined} data-left={from.x + start > 0 || undefined}
      onAnimationEnd={event => { if (event.target === event.currentTarget) arrive(); }}>
      <span className={styles.sit}><img src={src} alt="" /><i /><i /></span>
      <span className={styles.run}><img src={src} alt="" /></span>
    </span>
  </span>;
}
