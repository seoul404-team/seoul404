import type { GameCode } from "../../games";

// Figma 3455:42604 · 402 × 3600 픽셀 원화 기준
const points: Record<GameCode, [number, number]> = {
  "1-1": [126, 3338],
  "1-2": [208, 3222],
  "1-3": [234, 3108],
  "1-4": [166, 3030],
  "2-1": [264, 2962],
  "2-2": [324, 2684],
  "2-3": [324, 2552],
  "3-1": [226, 2380],
  "3-2": [130, 2276],
  "4-1": [266, 1938],
  "4-2": [302, 1790],
  "4-3": [284, 1676],
  "5-1": [140, 1124],
  "5-2": [204, 990],
  "5-3": [254, 880],
  "bonus-1": [95, 2040],
  "bonus-2": [105, 2800],
};

export function mapPosition(code: GameCode) {
  const [x, y] = points[code];
  return { left: (x / 402) * 100 + "%", top: (y / 3600) * 100 + "%" };
}

// 다음 잠긴 버튼과 현재 플레이 가능한 마지막 버튼 사이까지 지도를 밝힌다.
export function fogHeight(frontier: GameCode, locked: GameCode) {
  return ((points[frontier][1] + points[locked][1]) / 2 / 3600) * 100 + "%";
}

export function chapterAt(y: number) {
  const boundaries = [
    [points["1-4"], points["2-1"]],
    [points["2-3"], points["3-1"]],
    [points["3-2"], points["4-1"]],
    [points["4-3"], points["5-1"]],
  ];
  const index = boundaries.findIndex(([lower, upper]) => y >= (lower[1] + upper[1]) / 2);
  return index < 0 ? 5 : index + 1;
}
