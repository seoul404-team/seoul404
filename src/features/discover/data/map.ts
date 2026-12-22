// V8 3455:49621. 물건 모양은 유지하고 실제 발견 여부로 색상과 실루엣을 고른다.
const pinVariants = {
  bench: ["bench", "bench-found"],
  ramen: ["ramen", "ramen-found"],
  telescope: ["telescope-unfound", "telescope"],
  drone: ["drone-unfound", "drone"],
} as const;

export function pinImage(icon: keyof typeof pinVariants, found: boolean) {
  return `/v8/discover/${pinVariants[icon][found ? 1 : 0]}.svg`;
}

export { mapPoint, hasMapPoint } from "../../places/data/mapPoints";

export const namsanFocus: Record<string, string> = {
  전체: "tower",
  먹거리: "tonkatsu",
  "카페/바": "piknic",
  볼거리: "tower",
  산책: "park",
  "숨은 명소": "jamdubong",
};
