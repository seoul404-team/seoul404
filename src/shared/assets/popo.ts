import type { CSSProperties } from "react";

// 저장된 색 번호 순서. 프로필의 색상 칩과 원화의 몸통, 귀, 발 그림자는 서로 다르다.
// 앱의 강조색은 라임을 직접 쓰지 않고 아래 값으로 고른 포포를 따라간다.
// soft는 연한 바탕, glow는 어두운 바탕 위의 강조색, onGlow는 그 위의 글자색, glowSide는 도트 버튼의 옆면이다.
// mark와 marked는 드래그한 글자와 저장 버튼의 바탕색과 글자색이다. 검정과 라임은 서로 뒤집고, 대비는 4.5:1 이상으로 고른다.
export const popoColors = [
  { name: "검정", chip: "#272729", pencil: "#ffffff", body: "#000000", ears: "#d4fc4f", feet: "#383737", ink: "#1c1c1e", mark: "#d4fc4f", marked: "#1c1c1e", soft: "#eefeb9", glow: "#d4fc4f", onGlow: "#1c1c1e", glowSide: "#8cb31e" },
  { name: "주황", chip: "#ff6f00", pencil: "#ffffff", body: "#ff6e00", ears: "#ffe44a", feet: "#d95015", ink: "#853400", mark: "#ff6f00", marked: "#000000", soft: "#ffc599", glow: "#ff6f00", onGlow: "#000000", glowSide: "#d95015" },
  { name: "분홍", chip: "#ff3ba7", pencil: "#ffffff", body: "#ff3ba7", ears: "#ffa2d5", feet: "#b90a6b", ink: "#8b004e", mark: "#ff3ba7", marked: "#000000", soft: "#ffb1dc", glow: "#ff3ba7", onGlow: "#000000", glowSide: "#b90a6b" },
  { name: "라임", chip: "#d4fc4f", pencil: "#000000", body: "#d4fc4f", ears: "#1c1c1e", feet: "#b5d742", ink: "#425b00", mark: "#1c1c1e", marked: "#d4fc4f", soft: "#eefeb9", glow: "#d4fc4f", onGlow: "#1c1c1e", glowSide: "#8cb31e" },
  { name: "보라", chip: "#893fff", pencil: "#ffffff", body: "#893fff", ears: "#ffe44a", feet: "#5d0ce0", ink: "#4f00ad", mark: "#893fff", marked: "#ffffff", soft: "#d0b2ff", glow: "#893fff", onGlow: "#ffffff", glowSide: "#5d0ce0" },
  { name: "민트", chip: "#00e9a7", pencil: "#000000", body: "#00e9a7", ears: "#ff9ec4", feet: "#008962", ink: "#005c42", mark: "#00e9a7", marked: "#000000", soft: "#b0f7e1", glow: "#00e9a7", onGlow: "#000000", glowSide: "#008962" },
];

// 포포네컷 공유 보상. 자유 모드에서는 공유 전에도 미리 입어 볼 수 있다.
export const hiddenColor = 5;

// 30 × 26도트 자세 여덟 칸: 0 앉기, 1 눈 감기, 3·4 달리기
export const popoSheet = (color: number) =>
  `/v8/explore/popo-${popoColors[color] ? color : 0}.webp`;

export function popoTheme(index: number) {
  const { chip, pencil, ink, mark, marked, soft, glow, onGlow } = popoColors[index] ?? popoColors[0];
  return {
    "--popo-accent": chip,
    "--popo-ink": ink,
    "--popo-pencil": pencil,
    "--popo-mark": mark,
    "--popo-marked": marked,
    "--popo-soft": soft,
    "--popo-glow": glow,
    "--popo-on-glow": onGlow,
  } as CSSProperties & Record<`--popo-${string}`, string>;
}

// 프로필 배경. 저장되는 값은 id이므로 바꾸지 않는다. 연한 색은 지도 핀의 Accent Light와 같다.
export const popoBackgrounds = [
  { id: "white", fill: "#ffffff" },
  { id: "lime-light", fill: "#eefeb9" },
  { id: "orange-light", fill: "#ffc599" },
  { id: "pink-light", fill: "#ffb1dc" },
  { id: "purple-light", fill: "#d0b2ff" },
  { id: "black", fill: popoColors[0].chip },
  { id: "lime", fill: popoColors[3].chip },
  { id: "orange", fill: popoColors[1].chip },
  { id: "pink", fill: popoColors[2].chip },
  { id: "purple", fill: popoColors[4].chip },
];

// 사진은 기기에서 줄인 JPEG만 받는다. 저장 칸과 CSS에 그대로 들어가므로 형식과 길이를 제한한다.
export function isPhoto(value: unknown): value is string {
  return typeof value === "string" && value.length <= 300_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);
}

export function isPopoBackground(value: unknown): value is string {
  return popoBackgrounds.some(({ id }) => id === value) || isPhoto(value);
}

export function popoBackground(value?: string) {
  if (isPhoto(value)) return `url("${value}") center/cover`;
  return (popoBackgrounds.find(({ id }) => id === value) ?? popoBackgrounds[0]).fill;
}
