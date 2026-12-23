import type { CSSProperties } from "react";
import styles from "./Confetti.module.scss";

// 427 × 560 원화에서 배경을 제외한 각 조각의 x, y, 너비, 높이.
const pieces = [
  [289, 68, 4, 8], [377, 68, 8, 8], [213, 128, 8, 4], [173, 140, 4, 4],
  [117, 148, 4, 4], [253, 160, 4, 4], [337, 164, 8, 4], [21, 184, 8, 4],
  [165, 188, 4, 8], [177, 192, 8, 4], [61, 196, 4, 4], [345, 212, 4, 8],
  [153, 216, 8, 4], [149, 220, 4, 4], [149, 260, 4, 4], [373, 280, 4, 8],
  [281, 284, 8, 4], [229, 304, 4, 4], [49, 308, 4, 4], [137, 316, 8, 4],
  [301, 316, 4, 4], [313, 324, 4, 8], [385, 328, 4, 4], [265, 340, 4, 4],
  [281, 372, 4, 4], [357, 372, 8, 4], [381, 400, 8, 8], [153, 408, 4, 4],
  [133, 432, 8, 4], [381, 460, 4, 4], [301, 496, 4, 8], [377, 512, 4, 4],
  [0, 520, 5, 8], [273, 520, 4, 4],
].map(([x, y, width, height], index) => {
  // 좌우에서 동시에 출발하되 높이와 거리를 따로 분산해 궤적이 교차하게 한다.
  const direction = index % 2 === 0 ? 1 : -1;
  const rise = 18 + (index * 13) % 47;
  const reach = 12 + ((index * 11) % 34) * 2.5;
  return {
    "--x": `${x}px`,
    "--y": `${y}px`,
    width,
    height,
    backgroundPosition: `-${x}px -${y}px`,
    "--launch-x": direction > 0 ? `-${width}px` : "100%",
    "--reach": `${direction * reach}cqw`,
    "--rise": `-${rise}cqh`,
    "--ascent": `${220 + rise * 5 + (index * 41) % 155}ms`,
    "--descent": `${815 + rise * 8 + (index * 139) % 571}ms`,
    "--spin": `${direction * (180 + (index * 137) % 540)}deg`,
  } satisfies CSSProperties & Record<`--${string}`, string>;
});

export function Confetti() {
  return (
    <div className={styles.field} aria-hidden="true">
      {pieces.map((style) => <i key={style.backgroundPosition} style={style} />)}
    </div>
  );
}
