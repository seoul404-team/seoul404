import { useEffect, type CSSProperties } from "react";
import { playSound, wakeSound, type Sound } from "../../../shared/audio/sound";
import { useDotMotion } from "./useDotMotion";

// 캡슐 뚜껑이 열리는 때(초)
const open = 0.2;
const colors = ["#ffe05c", "#ff8fd8", "#ffffff", "#b9a2ff", "#00e9a7", "#ff9a4a"];
// 양옆에서 한 번 터져 올랐다가 떨어지는 색종이. 짝수는 왼쪽, 홀수는 오른쪽에서 나온다.
const papers = Array.from({ length: 56 }, (_, i) => {
  const side = i % 2 ? -1 : 1;
  return {
    left: i % 2 ? "100%" : 0,
    "--x": side * (12 + i * 37 % 76) + "cqw",
    "--y": -(22 + i * 23 % 42) + "cqh",
    "--time": 1900 + i * 130 % 900 + "ms",
    "--wait": open * 1000 + 150 + i * 17 % 160 + "ms",
    "--flip": 240 + i * 50 % 200 + "ms",
    background: colors[i % colors.length],
  } as CSSProperties;
});

// 빰 빠 빠 밤! 멜로디 아래에 화음을 깔고, 색종이가 터질 때 펑 소리를 낸다.
const tune: Sound[] = [
  { at: 0.1, from: 1, length: 0.18, volume: 0.05, wave: "noise" },
  ...[[0.15, 523, 392], [0.33, 523, 392], [0.45, 523, 392]].flatMap(([at, high, low]): Sound[] => [
    { at, from: high, length: 0.11, volume: 0.045 },
    { at, from: low, length: 0.11, volume: 0.06, wave: "triangle" },
  ]),
  ...[[0.57, 698, 440], [0.77, 659, 392]].flatMap(([at, high, low]): Sound[] => [
    { at, from: high, length: 0.18, volume: 0.045 },
    { at, from: low, length: 0.18, volume: 0.06, wave: "triangle" },
  ]),
  { at: 0.97, from: 784, length: 0.8, volume: 0.045 },
  { at: 0.97, from: 659, length: 0.8, volume: 0.06, wave: "triangle" },
  { at: 0.97, from: 523, length: 0.8, volume: 0.06, wave: "triangle" },
];

export function Fanfare({ sound }: { sound: boolean }) {
  const motion = useDotMotion<HTMLDivElement>("fanfare");
  useEffect(() => {
    const context = sound ? wakeSound() : undefined;
    if (!context) return;
    const output = context.createGain();
    output.connect(context.destination);
    for (const note of tune) playSound(context, output, note, context.currentTime + open + note.at);
    // 화면을 닫으면 울리던 소리도 멈춘다.
    return () => output.disconnect();
  }, [sound]);
  return <div className="rc-fanfare" aria-hidden="true" ref={motion}>{papers.map((style, i) => <i key={i} style={style} />)}</div>;
}
