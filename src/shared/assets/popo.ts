import type { CSSProperties } from "react";

// 저장된 색 번호 순서. 프로필의 색상 칩과 원화의 몸통, 귀, 발 그림자는 서로 다르다.
export const popoColors = [
  { name: "검정", chip: "#1c1c1e", pencil: "#ffffff", body: "#000000", ears: "#d4fc4f", feet: "#383737", ink: "#1c1c1e" },
  { name: "주황", chip: "#ff6f00", pencil: "#ffffff", body: "#ff6e00", ears: "#ffe44a", feet: "#d95015", ink: "#853400" },
  { name: "분홍", chip: "#ff3ba7", pencil: "#ffffff", body: "#ff3ba7", ears: "#ffa2d5", feet: "#b90a6b", ink: "#8b004e" },
  { name: "라임", chip: "#d4fc4f", pencil: "#000000", body: "#d4fc4f", ears: "#1c1c1e", feet: "#b5d742", ink: "#425b00" },
  { name: "보라", chip: "#893fff", pencil: "#ffffff", body: "#893fff", ears: "#ffe44a", feet: "#5d0ce0", ink: "#4f00ad" },
];

export function popoTheme(index: number) {
  const { chip, pencil, ink } = popoColors[index] ?? popoColors[0];
  return {
    "--popo-accent": chip,
    "--popo-ink": ink,
    "--popo-pencil": pencil,
  } as CSSProperties & Record<`--popo-${string}`, string>;
}
