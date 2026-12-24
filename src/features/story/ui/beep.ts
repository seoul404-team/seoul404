let audio: AudioContext | undefined;

// 원본 게임의 짧은 효과음. 브라우저가 소리를 막으면 조용히 넘어간다.
export function beep(from: number, to: number, seconds: number, type: OscillatorType, volume: number) {
  try {
    audio ??= new AudioContext();
    if (audio.state !== "running") {
      void audio.resume().catch(() => {});
      return;
    }
    const tone = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    tone.type = type;
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(now + seconds);
  } catch {
    /* 소리 없이 진행 */
  }
}
