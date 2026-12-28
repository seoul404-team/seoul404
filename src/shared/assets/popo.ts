import type { CSSProperties } from "react";

// 저장된 색 번호 순서. 프로필의 색상 칩과 원화의 몸통, 귀, 발 그림자는 서로 다르다.
// mark와 marked는 드래그한 글자의 바탕색과 글자색이다. 검정과 라임은 서로 뒤집고, 대비는 4.5:1 이상으로 고른다.
export const popoColors = [
  { name: "검정", chip: "#272729", pencil: "#ffffff", body: "#000000", ears: "#d4fc4f", feet: "#383737", ink: "#1c1c1e", mark: "#d4fc4f", marked: "#1c1c1e" },
  { name: "주황", chip: "#ff6f00", pencil: "#ffffff", body: "#ff6e00", ears: "#ffe44a", feet: "#d95015", ink: "#853400", mark: "#ff6f00", marked: "#000000" },
  { name: "분홍", chip: "#ff3ba7", pencil: "#ffffff", body: "#ff3ba7", ears: "#ffa2d5", feet: "#b90a6b", ink: "#8b004e", mark: "#ff3ba7", marked: "#000000" },
  { name: "라임", chip: "#d4fc4f", pencil: "#000000", body: "#d4fc4f", ears: "#1c1c1e", feet: "#b5d742", ink: "#425b00", mark: "#1c1c1e", marked: "#d4fc4f" },
  { name: "보라", chip: "#893fff", pencil: "#ffffff", body: "#893fff", ears: "#ffe44a", feet: "#5d0ce0", ink: "#4f00ad", mark: "#893fff", marked: "#ffffff" },
];

export function popoTheme(index: number) {
  const { chip, pencil, ink, mark, marked } = popoColors[index] ?? popoColors[0];
  return {
    "--popo-accent": chip,
    "--popo-ink": ink,
    "--popo-pencil": pencil,
    "--popo-mark": mark,
    "--popo-marked": marked,
  } as CSSProperties & Record<`--popo-${string}`, string>;
}
