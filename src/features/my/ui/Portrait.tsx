import cat from "../../../../public/v8/profile/cat.svg?raw";
import { popoColors } from "../../../shared/assets/popo";

const portraits = popoColors.map(({ body, ears, feet }) => {
  const svg = cat
    .replace('fill="black"', `fill="${body}"`)
    .replace("#D4FC4F", ears)
    .replace("#383737", feet);
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
});

export function Portrait({ color }: { color: number }) {
  return (
    <span className="pr-portrait" aria-hidden="true" style={{ backgroundImage: portraits[color] ?? portraits[0] }} />
  );
}
