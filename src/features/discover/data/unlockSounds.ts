import type { Sound } from "../../../shared/audio/sound";
import { unlockBeats } from "../hooks/useUnlockScene";
import { popoBeats } from "../hooks/usePopoReturn";

const fly = unlockBeats.hold / 1000, land = fly + unlockBeats.drop / 1000, card = land + unlockBeats.rise / 1000;
// 포포가 쏙 올라오는 소리
const popoUp = (at: number): Sound[] => [
  { at, from: 587, to: 1175, length: 0.1, volume: 0.045, wave: "triangle" },
  { at: at + 0.1, from: 1175, to: 988, length: 0.14, volume: 0.05, wave: "triangle" },
];

// at은 지도가 열리고 몇 초 뒤인지다. 카드가 들어가고, 핀에 톡 닿고, 빛이 번지고, 포포가 올라온다.
export const unlockSounds: Sound[] = [
  { at: fly, from: 988, to: 330, length: unlockBeats.drop / 1000, volume: 0.05, wave: "triangle", swell: 0.25 },
  { at: land, from: 0, length: 0.07, volume: 0.05, wave: "noise" },
  { at: land, from: 220, to: 70, length: 0.16, volume: 0.2, wave: "triangle" },
  ...[784, 988, 1175, 1568].map((from, i) => ({ at: land + 0.1 + i * 0.09, from, length: 0.22, volume: 0.03 })),
  { at: land + 0.1, from: 392, to: 1568, length: 0.6, volume: 0.04, wave: "triangle", swell: 0.35 },
  ...popoUp(card + 0.24),
];
// 건너뛰면 바로 나온 포포의 소리만 낸다.
export const skipUnlockSounds = popoUp(0.24);
// 카드를 닫으면 포포가 쏙 들어갔다가 추천 시트 위로 올라온다.
export const leaveSounds: Sound[] = [
  { at: 0, from: 988, to: 440, length: 0.14, volume: 0.05, wave: "triangle" },
  ...popoUp((popoBeats.hide + 300) / 1000),
];
