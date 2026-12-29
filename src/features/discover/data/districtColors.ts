import type { districtBoundaries } from "./districtBoundaries";

// 권역은 바탕색으로 구분한다. 길과 건물은 그 색에 흰색이나 검은색을 조금만 섞어 핀보다 뒤로 물러나게 한다.
export type MapTone = Record<"ground" | "green" | "trees" | "road" | "roof" | "light" | "dark", string>;

export const waterColor = "#d5e2e7";
export const outsideTone: MapTone = {
  ground: "#f4f5f2", green: "#e3eae0", trees: "#dbe5d9", road: "#ffffff", roof: "#f8f9f7", light: "#edefec", dark: "#e7e9e6",
};
export const districtTones = {
  gangnam: { ground: "#dddedd", green: "#e8e9e8", trees: "#e8e9e8", road: "#f8f8f8", roof: "#e4e5e4", light: "#d7d8d7", dark: "#d0d1d0" },
  namsan: { ground: "#eaf0bc", green: "#e5ecb3", trees: "#e5ecb3", road: "#fbfcf2", roof: "#eef3c9", light: "#e4eab7", dark: "#dce2b1" },
  mangwon: { ground: "#e2d8f5", green: "#ebe4f8", trees: "#ebe4f8", road: "#f9f7fd", roof: "#e8e0f7", light: "#dcd3ef", dark: "#d4cbe6" },
  seongsu: { ground: "#fadcc7", green: "#fce7d9", trees: "#fce7d9", road: "#fef8f4", roof: "#fbe3d2", light: "#f4d7c2", dark: "#ebcfbb" },
  euljiro: { ground: "#f8d4e3", green: "#fae2ec", trees: "#fae2ec", road: "#fef6f9", roof: "#f9dde9", light: "#f2cfdd", dark: "#e9c7d5" },
} satisfies Record<keyof typeof districtBoundaries, MapTone>;

// 동네 뱃지. 바탕은 지도 색이고 글자는 같은 계열에서 대비 4.5:1을 넘는 진한 색이다.
export const districtInks: Record<keyof typeof districtBoundaries, string> = {
  gangnam: "#4a4b4d", namsan: "#59660f", mangwon: "#5b3aa6", seongsu: "#9c450a", euljiro: "#a32060",
};
export const seoulInk = "#2f5566";

// 픽셀 외곽선. 각 권역에서 가장 진한 색보다 한 단계 더 진하다.
export const districtOutlines: Record<keyof typeof districtBoundaries, string> = {
  gangnam: "#b7b8b9", namsan: "#c4cf7a", mangwon: "#c0ace4", seongsu: "#ecb692", euljiro: "#e8a7c4",
};
