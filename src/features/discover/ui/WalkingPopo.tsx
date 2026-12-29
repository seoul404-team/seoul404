import { popoSheet } from "../../../shared/assets/popo";
import { useGameStore } from "../../progress";
import styles from "./WalkingPopo.module.scss";

// 접힌 시트 위를 걷다가, 시트가 움직이거나 올라오면 그 자리에 앉아 눈만 굴린다.
export function WalkingPopo({ still }: { still: boolean }) {
  const { state: { color } } = useGameStore();
  const src = popoSheet(color);
  return (
    <span className={styles.track} aria-hidden="true" data-still={still || undefined}>
      <span className={styles.popo}>
        <img className={styles.sit} src={src} alt="" />
        <img className={styles.run} src={src} alt="" />
        <i /><i />
      </span>
    </span>
  );
}
