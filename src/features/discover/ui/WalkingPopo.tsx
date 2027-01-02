import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { popoSheet } from "../../../shared/assets/popo";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { useGameStore } from "../../progress";
import type { PopoHandoff } from "../model/popoHandoff";
import styles from "./WalkingPopo.module.scss";

// 접힌 시트 위 왼쪽에서 자세를 바꿔 가며 쉬다가 가끔 한 바퀴 돌고, 시트가 움직이거나 올라오면 그 자리에 앉아 눈만 굴린다.
// 내 위치로 떠날 때는 걸어간 거리를 남기고, 내 위치에서 돌아올 때는 그곳에서 시트까지 달려온다.
export function WalkingPopo({ still, rises, handoff }: { still: boolean; rises?: boolean; handoff?: RefObject<PopoHandoff> }) {
  const popo = useRef<HTMLSpanElement>(null);
  const [from, setFrom] = useState<PopoHandoff["left"]>();
  useLayoutEffect(() => {
    const element = popo.current;
    const left = handoff?.current.left;
    // 지도에서 벗어나 사라진 지 오래된 자리는 쓰지 않는다.
    if (left && !still && performance.now() - left.at < 100) setFrom(left);
    return () => {
      if (handoff && element) handoff.current.walked = Number(getComputedStyle(element).transform.split(",")[4]) || 0;
    };
  }, [handoff]);
  if (still && from) setFrom(undefined);
  const { state: { color } } = useGameStore();
  const src = popoSheet(color);
  return (
    <span className={styles.track} aria-hidden="true" data-still={still || undefined} data-rises={(rises && !from) || undefined}
      data-returns={from ? from.x > 0 ? "left" : "right" : undefined}
      style={from && { "--from-x": from.x + "px", "--from-y": from.y + "px", "--from-scale": from.scale } as CSSProperties}
      onAnimationEnd={event => { if (event.target === event.currentTarget) setFrom(undefined); }}>
      <span className={styles.popo} ref={popo}>
        <span className={styles.rest}>
          <span className={styles.poses}>
            <img src={src} alt="" />
            <MoodPopo mood="tilt" color={color} />
            <MoodPopo mood="happy" color={color} />
            <svg className={styles.twinkle} viewBox="0 0 30 26"><path d="M25 7h1v1h1v1h-1v1h-1v-1h-1v-1h1z" /><path d="M3 4h1v1h1v1h-1v1h-1v-1h-1v-1h1z" /></svg>
          </span>
        </span>
        <span className={styles.run}><img src={src} alt="" /></span>
        <i /><i />
      </span>
    </span>
  );
}
