import { popoColors } from "../../../shared/assets/popo";

export function Popo({ color }: { color: number }) {
  return (
    <span className="v-popo">
      <img alt="" src="/v8/popo.svg" />
      {color > 0 && <span style={{ backgroundColor: popoColors[color]?.hex }} />}
    </span>
  );
}
