import type { Sound } from "../../../shared/audio/sound";
import { pitch, readBar, type Song } from "../../../shared/audio/useMusic";

const beat = 60 / 126;

// 한 마디에 네 박자. 앞은 베이스, 뒤는 함께 울리는 세 음이다.
const G = ["G2", "B3", "D4", "G4"], Em = ["E2", "B3", "E4", "G4"], C = ["C3", "C4", "E4", "G4"];
const D = ["D3", "A3", "D4", "F#4"], Am = ["A2", "C4", "E4", "A4"], Bm = ["B2", "B3", "D4", "F#4"];
const chords = [G, Em, C, D, G, Em, Am, D, C, D, Bm, Em, C, D, G, D];

const tune = [
  "G5:.5 B5:.5 D6:.5 B5:.5 G5:.5 -:.5 D5:1", "E5:.5 G5:.5 B5:.5 G5:.5 E5:1 -:1",
  "C5:.5 E5:.5 G5:.5 E5:.5 A5:1 G5:1", "F#5:.5 A5:.5 F#5:.5 D5:.5 D5:1 -:1",
  "G5:.5 B5:.5 D6:.5 B5:.5 G5:.5 -:.5 D5:1", "E5:.5 G5:.5 B5:1 A5:.5 G5:.5 E5:1",
  "C6:.5 B5:.5 A5:.5 G5:.5 E5:1 A5:1", "F#5:.5 G5:.5 A5:.5 C6:.5 A5:1 -:1",
  "G5:1 E5:.5 G5:.5 C6:1 G5:1", "A5:1 F#5:.5 A5:.5 D6:1 A5:1",
  "B5:.5 D6:.5 B5:.5 F#5:.5 B5:1 -:1", "G5:.5 B5:.5 G5:.5 E5:.5 G5:1 -:1",
  "E5:.5 G5:.5 C6:.5 B5:.5 A5:.5 G5:.5 E5:1", "F#5:.5 A5:.5 D6:.5 C6:.5 A5:1 F#5:1",
  "G5:.5 B5:.5 D6:1 B5:1 G5:1", "A5:.5 F#5:.5 D5:1 -:2",
];

function compose(): Song {
  const sounds: Sound[] = [];
  chords.forEach(([root, ...chord], bar) => {
    const add = (at: number, from: number, beats: number, volume: number, wave: Sound["wave"]) =>
      sounds.push({ at: (bar * 4 + at) * beat, from, length: beats * beat, volume, wave, swell: 0.008 });
    for (const at of [0, 1.5, 2, 3]) add(at, pitch(root), 0.7, 0.15, "triangle");
    for (const at of [1, 2.5, 3.5]) for (const note of chord) add(at, pitch(note), 0.25, 0.0135, "square");
    for (const at of [0.5, 1.5, 2.5, 3.5]) add(at, 1, 0.12, 0.021, "noise");
    for (const { at, from, beats } of readBar(tune[bar])) add(at, from, beats * 0.95, 0.045, "square");
  });
  return { sounds: sounds.sort((a, b) => a.at - b.at), length: chords.length * 4 * beat };
}

export const mapSong = compose();
