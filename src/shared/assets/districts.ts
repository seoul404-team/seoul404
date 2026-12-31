import type { CSSProperties } from "react";

// 동네 뱃지. 바탕은 지도 색이고 글자는 같은 계열에서 대비 4.5:1을 넘는 진한 색이다.
export const districtInks = {
  gangnam: "#4a4b4d", namsan: "#59660f", mangwon: "#5b3aa6", seongsu: "#9c450a", euljiro: "#a32060",
} as const;

// 픽셀 외곽선. 각 권역에서 가장 진한 색보다 한 단계 더 진하다.
export const districtOutlines = {
  gangnam: "#b7b8b9", namsan: "#c4cf7a", mangwon: "#c0ace4", seongsu: "#ecb692", euljiro: "#e8a7c4",
} as const;

// 동네 버튼의 글자와 테두리. 동네를 고르기 전에는 스타일에 정한 회색을 쓴다.
export const districtTheme = (id?: string) => id && id in districtInks
  ? { "--area-ink": districtInks[id as keyof typeof districtInks], "--area-line": districtOutlines[id as keyof typeof districtOutlines] } as CSSProperties
  : undefined;
