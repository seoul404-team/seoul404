import type { Sound } from "../../../shared/audio/sound";

export const introSounds: Sound[] = [
  // 남산의 밤과 별
  { at: 0.3, from: 110, length: 4, volume: 0.07, wave: "triangle", swell: 1 },
  { at: 0.3, from: 165, length: 4, volume: 0.04, wave: "triangle", swell: 1.4 },
  { at: 0.7, from: 1568, length: 0.3, volume: 0.02, wave: "sine" },
  { at: 1.3, from: 2093, length: 0.3, volume: 0.02, wave: "sine" },
  // 별똥별이 산 너머로 떨어진다. 멀리서 낮게 울리고 빛이 반짝인다.
  { at: 1.9, from: 1900, to: 520, length: 0.65, volume: 0.03, wave: "triangle", swell: 0.08 },
  { at: 2.5, from: 82, to: 62, length: 1.1, volume: 0.12, wave: "sine", swell: 0.06 },
  { at: 2.6, from: 1319, length: 0.35, volume: 0.03, wave: "sine", swell: 0.02 },
  { at: 2.72, from: 1976, length: 0.6, volume: 0.03, wave: "sine", swell: 0.02 },
  // 산으로 다가간다.
  { at: 3.3, from: 180, to: 620, length: 1.1, volume: 0.05, wave: "triangle", swell: 0.5 },
  // 숲속의 우주선
  { at: 4.5, from: 98, length: 3.4, volume: 0.07, wave: "triangle", swell: 0.7 },
  { at: 4.5, from: 147, length: 3.4, volume: 0.04, wave: "triangle", swell: 1 },
  { at: 6.5, from: 880, length: 0.12, volume: 0.02 },
  // 문이 내려와 계단이 된다.
  { at: 7.3, from: 1, length: 0.6, volume: 0.03, wave: "noise", swell: 0.1 },
  { at: 7.4, from: 130, to: 300, length: 0.95, volume: 0.03 },
  { at: 8.35, from: 130, to: 50, length: 0.2, volume: 0.07 },
  // 포포가 빼꼼 내다보다 숨고, 다시 나와 앉는다.
  { at: 9, from: 500, to: 1250, length: 0.14, volume: 0.045 },
  { at: 9.85, from: 1100, to: 450, length: 0.1, volume: 0.035 },
  { at: 10.05, from: 420, to: 840, length: 0.12, volume: 0.045 },
  { at: 10.5, from: 330, to: 200, length: 0.1, volume: 0.04 },
  { at: 11.05, from: 260, to: 780, length: 0.5, volume: 0.05, wave: "triangle", swell: 0.1 },
  // 두리번두리번
  { at: 12, from: 720, to: 600, length: 0.07, volume: 0.03 },
  { at: 12.5, from: 600, to: 720, length: 0.07, volume: 0.03 },
  { at: 13, from: 720, to: 600, length: 0.07, volume: 0.03 },
  // ??
  { at: 13.9, from: 660, to: 880, length: 0.14, volume: 0.045 },
  { at: 14.1, from: 880, to: 1320, length: 0.28, volume: 0.045 },
];
