import type { Sound } from "../../../shared/audio/sound";

const notes = (list: [at: number, from: number][], length: number, volume: number, wave?: Sound["wave"]) =>
  list.map(([at, from]): Sound => ({ at, from, length, volume, wave }));

export const endingSounds: Sound[] = [
  // 우주선 불이 켜지고 포포가 단추를 누른다.
  { at: 0.3, from: 80, to: 220, length: 0.7, volume: 0.04, swell: 0.2 },
  ...notes([[1, 880], [1.25, 1175]], 0.09, 0.03),
  // 화면이 켜지고 집으로 가는 길을 찾는다.
  { at: 1.95, from: 300, to: 1200, length: 0.2, volume: 0.035 },
  ...notes([2.2, 2.34, 2.48, 2.62, 2.76, 2.9].map((at, i) => [at, 900 + i * 120]), 0.05, 0.025),
  ...notes([[3.05, 1047], [3.17, 1568]], 0.14, 0.035),
  { at: 3.5, from: 262, to: 523, length: 0.45, volume: 0.07, wave: "triangle" },
  { at: 4.1, from: 440, to: 1320, length: 0.45, volume: 0.035 },
  ...notes([[4.5, 1400], [4.6, 1400], [4.7, 1400], [4.8, 1760]], 0.05, 0.025),
  // 신난 포포
  ...notes([[5.4, 784], [5.52, 988], [5.64, 1175], [5.76, 1568]], 0.14, 0.04),
  // 뭉게뭉게 떠오르는 추억
  ...[6.5, 7, 7.4].map((at, i): Sound =>
    ({ at, from: 420 + i * 90, to: 760 + i * 120, length: 0.1, volume: 0.07, wave: "sine" })),
  ...notes([[8, 1047], [8.25, 1319], [8.5, 1568], [8.75, 1319], [9, 1760], [9.25, 1568], [9.5, 1319], [9.75, 1568]],
    0.4, 0.06, "triangle"),
  { at: 10.3, from: 1, length: 0.4, volume: 0.035, wave: "noise", swell: 0.05 },
  // 창밖을 알아챈다.
  ...notes([[11, 988], [11.12, 1480]], 0.12, 0.045),
  // 서로 손을 흔든다.
  ...notes([[12, 659], [12.2, 784], [12.4, 1047], [12.7, 988], [12.9, 784], [13.1, 1047]], 0.28, 0.07, "triangle"),
  // 이륙
  { at: 13.5, from: 1, length: 2, volume: 0.09, wave: "noise", swell: 0.8 },
  { at: 13.5, from: 55, to: 110, length: 1, volume: 0.12, wave: "triangle", swell: 0.3 },
  { at: 14.1, from: 110, to: 1500, length: 1.1, volume: 0.04, swell: 0.2 },
  // 하늘에서 반짝
  ...notes([[15.4, 2093], [15.5, 2637], [15.6, 3136]], 0.6, 0.035, "sine"),
  ...notes([[15.6, 523], [15.6, 659], [15.6, 784]], 0.7, 0.05, "triangle"),
];
