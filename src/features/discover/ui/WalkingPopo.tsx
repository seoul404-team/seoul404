import { popoSheet } from "../../../shared/assets/popo";
import { MoodPopo } from "../../../shared/ui/MoodPopo";
import { useGameStore } from "../../progress";
import styles from "./WalkingPopo.module.scss";

// 접힌 시트 위 왼쪽에서 자세를 바꿔 가며 쉬다가 가끔 한 바퀴 돌고, 시트가 움직이거나 올라오면 그 자리에 앉아 눈만 굴린다.
export function WalkingPopo({ still, rises }: { still: boolean; rises?: boolean }) {
  const { state: { color } } = useGameStore();
  const src = popoSheet(color);
  return (
    <span className={styles.track} aria-hidden="true" data-still={still || undefined} data-rises={rises || undefined}>
      <span className={styles.popo}>
        <span className={styles.rest}>
          <span className={styles.poses}>
            <img src={src} alt="" />
            <MoodPopo mood="tilt" color={color} />
            <MoodPopo mood="wink" color={color} />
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
