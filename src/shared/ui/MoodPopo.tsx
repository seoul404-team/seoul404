import { popoColors } from "../assets/popo";
import { moodArt } from "./moodArt";

// 검정 포포만 흰 테두리를 쓰고, 나머지는 탐사 맵의 포포처럼 어두운 테두리를 쓴다.
export function MoodPopo({ mood, color, className, label }: {
  mood: keyof typeof moodArt; color: number; className?: string; label?: string;
}) {
  const popo = popoColors[color] ?? popoColors[0];
  const dark = "#1c1c1e";
  const black = popo === popoColors[0];
  const fill: Record<string, string> = {
    outline: black ? "#fff" : dark, body: black ? dark : popo.body, ears: popo.ears, feet: popo.feet, eyes: "#fff", pupils: dark,
  };
  return (
    <svg className={className} viewBox="0 0 30 26" shapeRendering="crispEdges" data-popo-mood={mood}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {Object.entries(moodArt[mood]).map(([part, d]) => <path key={part} fill={fill[part]} d={d} />)}
    </svg>
  );
}
