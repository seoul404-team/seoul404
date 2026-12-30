import { useEffect } from "react";
import { playSound, wakeSound, type Sound } from "../../../shared/audio/sound";

// 화면이 열린 뒤의 시간에 맞춰 효과음을 낸다. 소리가 늦게 허락되면 이미 지나간 소리는 건너뛴다.
export function useSounds(sounds: Sound[] | undefined) {
  useEffect(() => {
    const context = sounds && wakeSound();
    if (!context) return;
    const opened = performance.now();
    const output = context.createGain();
    output.connect(context.destination);
    const play = () => {
      if (context.state !== "running") return;
      context.removeEventListener("statechange", play);
      const late = (performance.now() - opened) / 1000;
      for (const sound of sounds)
        if (sound.at >= late - 0.05) playSound(context, output, sound, context.currentTime + Math.max(0, sound.at - late));
    };
    context.addEventListener("statechange", play);
    play();
    return () => {
      context.removeEventListener("statechange", play);
      output.disconnect();
    };
  }, [sounds]);
}
