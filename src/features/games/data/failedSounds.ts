import type { Sound } from "../../../shared/audio/sound";

// 기존 실패음의 두 음색을 FAILED 화면에서 함께 재생한다.
export const failedSounds: Sound[] = [
  [880, 0, 0.1],
  [784, 0.1, 0.1],
  [880, 0.2, 0.5],
  [784, 0.78, 0.09],
  [698, 0.87, 0.09],
  [659, 0.96, 0.09],
  [587, 1.05, 0.09],
  [554, 1.14, 0.22],
  [587, 1.38, 0.6],
].flatMap<Sound>(([from, at, length]) => [
  { at, from, length, wave: "square", volume: 0.05 },
  { at, from: from / 2, length, wave: "triangle", volume: 0.07 },
]);
