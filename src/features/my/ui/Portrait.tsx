import { popoColors } from "../../../shared/assets/popo";

export function Portrait({ color }: { color: number }) {
  return (
    <span className="pr-portrait" aria-hidden="true">
      {color !== 0 && <span style={{ backgroundColor: popoColors[color]?.hex }} />}
    </span>
  );
}
