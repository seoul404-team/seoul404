import type { Sound } from "../../../shared/audio/sound";
import { pitch, readBar, type Song } from "../../../shared/audio/useMusic";
import type { Card } from "../model/recap";

const beat = 60 / 126;

// 한 마디에 네 박자. 앞은 베이스, 뒤는 함께 울리는 세 음이다. 밝은 코드만 쓴다.
const G = ["G2", "B3", "D4", "G4"], D = ["D3", "A3", "D4", "F#4"], C = ["C3", "C4", "E4", "G4"];
const chords = [G, D, C, D, G, D, C, D, G, D, C, D, C, D, G, G];

const tune = [
  "G5:.75 G5:.75 A5:.5 B5:1 G5:1", "A5:.75 A5:.75 G5:.5 F#5:1 D5:1",
  "E5:.5 F#5:.5 G5:1 C6:.5 B5:.5 A5:1", "A5:.5 B5:.5 A5:.5 F#5:.5 D5:1 -:1",
  "G5:.75 G5:.75 A5:.5 B5:1 D6:1", "C6:.75 B5:.75 A5:.5 F#5:1 A5:1",
  "G5:.5 F#5:.5 E5:.5 G5:.5 C6:1 B5:1", "A5:1 F#5:.5 G5:.5 A5:1 -:1",
  "D6:1.5 B5:.5 G5:1 B5:1", "D6:.5 C6:.5 B5:.5 A5:.5 F#5:1 A5:1",
  "C6:1.5 B5:.5 A5:.5 G5:.5 E5:1", "F#5:.5 G5:.5 A5:.5 B5:.5 A5:1 -:1",
  "E5:.5 G5:.5 C6:1 B5:.5 A5:.5 G5:1", "A5:.5 B5:.5 C6:.5 A5:.5 D6:1 C6:1",
  "B5:1 A5:.5 F#5:.5 G5:2", "G5:.5 B5:.5 D6:1 G5:1 -:1",
];

function compose(): Song {
  const sounds: Sound[] = [];
  chords.forEach(([root, ...chord], bar) => {
    const add = (at: number, from: number, beats: number, volume: number, wave: Sound["wave"], swell?: number, to?: number) =>
      sounds.push({ at: (bar * 4 + at) * beat, from, to, length: beats * beat, volume, wave, swell });
    // 드럼
    for (const at of [0, 1, 2, 3]) add(at, 150, 0.32, 0.2, "sine", 0.003, 42);
    for (const at of [1, 3]) {
      add(at, 1, 0.2, 0.05, "noise", 0.002);
      add(at + 0.03, 1, 0.28, 0.04, "noise", 0.002);
    }
    // 뒤쪽 절반은 하이햇을 촘촘하게 쳐서 더 신나게 한다.
    for (let at = 0.25; at < 4; at += 0.25)
      if (bar < 8 ? at % 1 === 0.5 : at % 1) add(at, 1, 0.07, 0.014, "noise", 0.001);
    if (bar % 8 === 7) [3, 3.25, 3.5, 3.75].forEach((at, i) => add(at, 1, 0.16, 0.025 + i * 0.005, "noise", 0.002));
    // 베이스와 건반
    for (let at = 0; at < 4; at += 0.5) add(at, pitch(root), 0.4, 0.09, "triangle");
    for (const at of [0, 0.75, 1.5, 2.5, 3.25])
      chord.forEach((note, i) => {
        add(at + i * 0.015, pitch(note), 0.5, 0.022, "triangle");
        add(at + i * 0.015, pitch(note) * 2, 0.25, 0.0077, "sine");
      });
    // 멜로디
    for (const { at, from, beats } of readBar(tune[bar])) {
      add(at, from, Math.max(0.45, beats), 0.07, "triangle");
      add(at, from * 2, Math.min(0.7, beats), 0.02, "sine");
    }
  });
  return { sounds: sounds.sort((a, b) => a.at - b.at), length: chords.length * 4 * beat, echo: beat * 0.75 };
}

export const recapSong = compose();

// 카드를 넘기는 소리와 상자에서 튀어나오는 소리
export const turnSound: Sound = { at: 0, from: 1175, to: 784, length: 0.07, volume: 0.09, wave: "triangle" };
export const openSound: Sound = { at: 0, from: 294, to: 1175, length: 0.22, volume: 0.05 };

// 카드가 열린 뒤의 움직임에 맞춘다. 영수증은 1.8초 동안 18번에 나눠 나오고, 여행자 유형은 1.15초에 나타난다.
export const printing = { steps: 18, length: 1.8 }, reveal = 1.15;
export const cardSounds: Partial<Record<Card, Sound[]>> = {
  receipt: Array.from({ length: printing.steps }, (_, i): Sound =>
    ({ at: i * printing.length / printing.steps, from: 1, length: 0.07, volume: i % 2 ? 0.045 : 0.06, wave: "noise" })),
  type: [
    ...["D5", "G5", "B5"].map((note): Sound => ({ at: reveal, from: pitch(note), length: 0.12, volume: 0.03 })),
    ...["G5", "B5", "D6"].map((note): Sound => ({ at: reveal + 0.16, from: pitch(note), length: 0.6, volume: 0.035 })),
  ],
};
