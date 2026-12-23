import type { CSSProperties } from "react";
import styles from "./Confetti.module.scss";

// V8 원화에서 읽은 위치, 크기, 색상으로 첫 프레임부터 34개 조각을 그린다.
const pieces = ([
  [289, 68, 4, 8, "#ff9acc"], [377, 68, 8, 8, "#ffffff"], [213, 128, 8, 4, "#a8dbff"],
  [173, 140, 4, 4, "#ff9acc"], [117, 148, 4, 4, "#d8fc60"], [253, 160, 4, 4, "#d8fc60"],
  [337, 164, 8, 4, "#d8fc60"], [21, 184, 8, 4, "#d8fc60"], [165, 188, 4, 8, "#ff9acc"],
  [177, 192, 8, 4, "#ff9acc"], [61, 196, 4, 4, "#a8dbff"], [345, 212, 4, 8, "#d8fc60"],
  [153, 216, 8, 4, "#ffe36c"], [149, 220, 4, 4, "#ffe36c"], [149, 260, 4, 4, "#ffffff"],
  [373, 280, 4, 8, "#a8dbff"], [281, 284, 8, 4, "#ffffff"], [229, 304, 4, 4, "#a8dbff"],
  [49, 308, 4, 4, "#d8fc60"], [137, 316, 8, 4, "#ffe36c"], [301, 316, 4, 4, "#a8dbff"],
  [313, 324, 4, 8, "#ffffff"], [385, 328, 4, 4, "#ffffff"], [265, 340, 4, 4, "#ff9acc"],
  [281, 372, 4, 4, "#ffe36c"], [357, 372, 8, 4, "#ff9acc"], [381, 400, 8, 8, "#a8dbff"],
  [153, 408, 4, 4, "#a8dbff"], [133, 432, 8, 4, "#ff9acc"], [381, 460, 4, 4, "#ffe36c"],
  [301, 496, 4, 8, "#ffe36c"], [377, 512, 4, 4, "#ffffff"], [0, 520, 5, 8, "#ffe36c"],
  [273, 520, 4, 4, "#d8fc60"],
] as const).map(([x, y, width, height, backgroundColor], index) => {
  // 좌우에서 동시에 출발하되 높이와 거리를 따로 분산해 궤적이 교차하게 한다.
  const direction = index % 2 === 0 ? 1 : -1;
  const rise = 18 + (index * 13) % 47;
  const reach = 12 + ((index * 11) % 34) * 2.5;
  return {
    "--x": `${x}px`,
    "--y": `${y}px`,
    width,
    height,
    backgroundColor,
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
      {pieces.map((style) => <i key={style["--x"] + ":" + style["--y"]} style={style} />)}
    </div>
  );
}
