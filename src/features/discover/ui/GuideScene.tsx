import { useGameStore } from "../../progress";
import { popoColors } from "../../../shared/assets/popo";
import { guideArrow, guidePopo } from "../data/guidePopo";
import { guideScenes, sceneSize } from "../data/guideScenes";
import styles from "./GuideScene.module.scss";

const place = (left: number, top: number, width: number) => ({
  left: left / sceneSize.width * 100 + "%", top: top / sceneSize.height * 100 + "%", width: width / sceneSize.width * 100 + "%",
});

export function GuideScene({ id, step, moving }: { id: string; step: number; moving: boolean }) {
  const { state } = useGameStore();
  const scene = guideScenes[id]?.[step - 1];
  const popo = popoColors[state.color] ?? popoColors[0];
  // 원화의 검정 포포에는 테두리가 없다. 나머지 색은 사진 위에서 묻히지 않게 어두운 테두리를 두른다.
  const fill: Record<string, string> = {
    outline: popo === popoColors[0] ? "none" : "#1c1c1e", body: popo.body, ears: popo.ears, feet: popo.feet,
    eyes: "#faf9fa", pupils: "#000", rim: "#cfcfcf", shade: "#9d9d9d", handle: "#707070", spark: "#ffb833",
  };
  return <div className={styles.scene} data-scene={step} data-moving={moving || undefined}>
    <img src={`/v8/confirmed/guide-${id}-${step}.webp`} width="342" height="208" loading={step > 2 ? "lazy" : "eager"} alt="" />
    {scene && <div aria-hidden="true">
      <i className={styles.shadow} data-pose={scene.popo.pose} style={place(...scene.shadow)} />
      <svg className={styles.popo} data-pose={scene.popo.pose} data-flip={scene.popo.flip} viewBox="-1 -1 30 26" shapeRendering="crispEdges"
        style={place(scene.popo.at[0] - 8, scene.popo.at[1] - 8, 240)}>
        {Object.entries(guidePopo[scene.popo.pose]).map(([part, d]) => <path key={part} fill={fill[part]} d={d} />)}
      </svg>
      {scene.arrows.map(({ at, to, width = 96 }) => <span key={at.join()} className={styles.arrow} data-to={to} style={place(...at, width)}>
        <svg viewBox="0 0 12 11" shapeRendering="crispEdges"><path fill="#000" d={guideArrow.outline} /><path fill={popo.glow} d={guideArrow.body} /></svg>
      </span>)}
    </div>}
  </div>;
}
