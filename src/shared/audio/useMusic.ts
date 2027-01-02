import { useEffect } from "react";
import { playSound, wakeSound, type Sound } from "./sound";

// 처음부터 끝까지 낸 뒤 바로 처음으로 이어지는 배경음악. sounds는 at 순서로 둔다.
// echo(초)를 주면 날카로운 소리를 깎고 메아리를 더하며, 없으면 도트 게임 소리 그대로 낸다.
export type Song = { sounds: Sound[]; length: number; echo?: number };

const steps: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// "F#4" 같은 음 이름을 높이(Hz)로 바꾼다.
export function pitch(name: string) {
  const sharp = name[1] === "#";
  return 440 * 2 ** ((steps[name[0]] + Number(sharp) + (Number(name.slice(sharp ? 2 : 1)) - 4) * 12 - 9) / 12);
}

// "G5:.5 -:1"처럼 적은 한 마디(음:박자, -는 쉼표)를 음마다 시작 박자와 길이로 푼다.
export function readBar(bar: string) {
  let at = 0;
  return bar.split(" ").flatMap((token) => {
    const [note, count] = token.split(":"), start = at, beats = Number(count);
    at += beats;
    return note === "-" ? [] : [{ at: start, from: pitch(note), beats }];
  });
}

const ahead = 1.5; // 미리 잡아 두는 시간(초)
const volume = 0.8;

export function useMusic(song: Song | undefined) {
  useEffect(() => {
    const context = song && wakeSound();
    if (!context) return;
    const output = context.createGain(), nodes: AudioNode[] = [output];
    output.gain.setValueAtTime(0, context.currentTime);
    output.gain.linearRampToValueAtTime(volume, context.currentTime + 0.3);
    if (song.echo) {
      const soft = context.createBiquadFilter(), echo = context.createDelay(1), wet = context.createGain();
      soft.frequency.value = 5200;
      echo.delayTime.value = song.echo;
      wet.gain.value = 0.2;
      output.connect(soft);
      soft.connect(context.destination);
      soft.connect(echo);
      echo.connect(wet);
      wet.connect(echo);
      wet.connect(context.destination);
      nodes.push(soft, echo, wet);
    } else output.connect(context.destination);

    let next = 0, begin = context.currentTime + 0.1;
    const fill = () => {
      while (begin + song.sounds[next].at < context.currentTime + ahead) {
        const sound = song.sounds[next], when = begin + sound.at;
        // 기기가 잠깐 멈춰 이미 지나간 음은 한꺼번에 몰아서 내지 않는다.
        if (when >= context.currentTime) playSound(context, output, sound, when);
        if (++next === song.sounds.length) {
          next = 0;
          begin += song.length;
        }
      }
    };
    fill();
    const timer = window.setInterval(fill, 250);
    // 다른 앱이나 탭으로 가면 멈추고, 돌아오면 이어서 낸다.
    const onVisibility = () => {
      if (document.hidden) void context.suspend().catch(() => {});
      else wakeSound();
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("click", wakeSound);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("click", wakeSound);
      output.gain.cancelScheduledValues(context.currentTime);
      output.gain.setTargetAtTime(0, context.currentTime, 0.12);
      window.setTimeout(() => nodes.forEach((node) => node.disconnect()), 800);
    };
  }, [song]);
}
