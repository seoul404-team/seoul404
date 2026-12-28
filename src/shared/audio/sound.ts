// 앱이 직접 만드는 8비트 소리. 음원 파일 없이 짧은 음을 이어 붙인다.
export type Sound = {
  at: number; // 영상의 몇 초에 나는지
  from: number; // 시작 높이(Hz). noise에서는 쓰지 않는다.
  to?: number; // 끝 높이
  length: number;
  volume: number;
  wave?: OscillatorType | "noise";
  swell?: number; // 서서히 커지는 시간
};

let audio: AudioContext | undefined;

// 브라우저는 화면을 누른 뒤에만 소리를 허락한다. 누를 때 부르면 다음 화면에서도 소리가 난다.
export function wakeSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== "running") void audio.resume().catch(() => {});
    return audio;
  } catch {
    // 소리를 지원하지 않으면 조용히 진행한다.
  }
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseOf(context: BaseAudioContext) {
  let noise = noises.get(context);
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    // 같은 값을 여덟 번씩 써서 오래된 게임기의 거친 소리를 낸다.
    for (let i = 0; i < samples.length; i++) samples[i] = i % 8 ? samples[i - 1] : Math.random() * 2 - 1;
    noises.set(context, noise);
  }
  return noise;
}

export function playSound(context: BaseAudioContext, output: AudioNode, sound: Sound, when: number) {
  const { from, to = from, length, volume, wave = "square", swell = 0.005 } = sound;
  const gain = context.createGain(), end = when + length;
  // 기본값 1이 첫 순간에 새어 나와 튀는 소리가 나지 않게 한다.
  gain.gain.value = 0;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(volume, when + swell);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  gain.connect(output);
  let source: AudioScheduledSourceNode;
  if (wave === "noise") {
    const noise = context.createBufferSource();
    noise.buffer = noiseOf(context);
    noise.loop = true;
    source = noise;
  } else {
    const tone = context.createOscillator();
    tone.type = wave;
    tone.frequency.setValueAtTime(from, when);
    tone.frequency.exponentialRampToValueAtTime(to, end);
    source = tone;
  }
  source.connect(gain);
  source.start(when);
  source.stop(end);
}

// 영상의 재생 시간을 따라가며 소리를 낸다. 소리가 막힌 동안 지나간 장면은 건너뛴다.
export function followVideo(video: HTMLVideoElement, sounds: Sound[]) {
  const context = wakeSound();
  if (!context) return;
  const output = context.createGain();
  output.connect(context.destination);
  let last = -1;
  let frame = requestAnimationFrame(function follow() {
    const now = video.currentTime;
    if (context.state === "running")
      for (const sound of sounds)
        if (sound.at > last && sound.at <= now && now - sound.at < 0.3)
          playSound(context, output, sound, context.currentTime);
    last = now;
    frame = requestAnimationFrame(follow);
  });
  document.addEventListener("click", wakeSound);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("click", wakeSound);
    // SKIP을 누르면 울리던 소리도 바로 멈춘다.
    output.disconnect();
  };
}
