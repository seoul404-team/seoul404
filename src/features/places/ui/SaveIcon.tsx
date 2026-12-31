import outline from "../../../../public/v8/discovery/star-line.svg?inline";
import star from "../../../../public/v8/discovery/star.svg?inline";
import styles from "./SaveIcon.module.scss";

// 저장은 어느 화면에서나 별이다. 저장하기 전에는 선, 저장한 뒤에는 채운 별을 쓴다.
// 저장 그룹의 모양이 따로 있으면 art로 받아 같은 방식으로 칠한다.
export function SaveIcon({ saved, art }: { saved: boolean; art?: string }) {
  return <i className={styles.icon} data-saved={saved} style={{ maskImage: `url("${art ?? (saved ? star : outline)}")` }} aria-hidden="true" />;
}
