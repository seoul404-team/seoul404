import type { Sound } from "../../../shared/audio/sound";
import { deal } from "../hooks/useCardDeal";
import { beats, finale } from "../model/stampBoard";

// at은 화면이 열리고 몇 초 뒤인지다. 스탬프 화면은 beats의 순간에 맞춘다.
const stampDown = (at: number): Sound[] => [
  { at, from: 0, length: 0.12, volume: 0.09, wave: "noise" },
  { at, from: 160, to: 45, length: 0.24, volume: 0.26, wave: "triangle" },
  ...[523, 659, 784].map((from, i) => ({ at: at + 0.16 + i * 0.09, from, length: 0.12, volume: 0.045 })),
  { at: at + 0.43, from: 1047, length: 0.6, volume: 0.045 },
  { at: at + 0.43, from: 523, length: 0.6, volume: 0.06, wave: "triangle" },
];

const untilStamp: Sound[] = [
  // 지지직, 복구 중 글씨
  { at: 0, from: 0, length: 0.2, volume: 0.035, wave: "noise" },
  ...[0.4, 0.52, 0.64, 0.76, 0.88].map((at) => ({ at, from: 880, length: 0.04, volume: 0.02 })),
  // 막대가 칩으로 벌어지고, 스탬프 다섯 개가 차오르고, 선이 뻗는다.
  { at: beats.boot, from: 196, to: 784, length: 0.24, volume: 0.04 },
  ...[392, 440, 523, 587, 659].map((from, i) => ({ at: beats.boot + 0.2 + i * 0.08, from, length: 0.1, volume: 0.06, wave: "triangle" as const })),
  { at: beats.wire + 0.25, from: 330, to: 660, length: 0.5, volume: 0.04, wave: "triangle", swell: 0.1 },
  // 새 스탬프로 빛이 달려가서 쿵 찍힌다.
  { at: beats.hit - 0.7, from: 220, to: 880, length: 0.7, volume: 0.035, swell: 0.5 },
];
export const stampSounds = [...untilStamp, ...stampDown(beats.hit)];
// 건너뛰면 찍히는 소리만 낸다.
export const skipSounds = stampDown(0);

// 서울을 다 복구했을 때: 색이 차오르는 동안 음이 올라가고, 기판이 열리는 순간 가장 크게 울린다.
const filling = (at: number): Sound[] => [
  { at, from: 131, to: 1047, length: 0.6, volume: 0.05, wave: "triangle", swell: 0.4 },
  ...[523, 659, 784, 988, 1175].map((from, i) => ({ at: at + i * 0.11, from, length: 0.1, volume: 0.03 })),
];
const restored = (at: number): Sound[] => [
  { at, from: 0, length: 0.16, volume: 0.09, wave: "noise" },
  { at, from: 160, to: 45, length: 0.3, volume: 0.28, wave: "triangle" },
  ...[1047, 1319, 1568].map((from) => ({ at, from, length: 1.2, volume: 0.035 })),
  { at, from: 262, length: 1.2, volume: 0.08, wave: "triangle" },
];
// 마지막 스탬프는 쿵 찍히는 소리에서 바로 차오르는 소리로 이어진다.
export const lastSounds = [...untilStamp, ...stampDown(beats.hit).slice(0, 2), ...filling(finale.fill), ...restored(finale.open)];
export const restoredSounds = restored(0);

// 카드를 다 받았을 때: 빠 바 밤!
const gotCards = (at: number): Sound[] => [
  ...[[0, 784], [0.1, 988], [0.2, 1175]].map(([wait, from]) => ({ at: at + wait, from, length: 0.1, volume: 0.045 })),
  { at: at + 0.32, from: 1568, length: 0.5, volume: 0.045 },
  { at: at + 0.32, from: 784, length: 0.5, volume: 0.06, wave: "triangle" },
];
export const cardSounds: Sound[] = [
  // 두 장이 탁 나타나고, 같이 뒤집힌다.
  { at: 0.04, from: 240, to: 80, length: 0.12, volume: 0.18, wave: "triangle" },
  { at: deal.flip, from: 392, to: 1175, length: 0.12, volume: 0.04 },
  { at: deal.flip + 0.12, from: 988, length: 0.14, volume: 0.045 },
  ...gotCards(deal.open),
];
export const skipCardSounds = gotCards(0);
