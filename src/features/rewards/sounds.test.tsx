// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cardSounds, lastSounds, restoredSounds, skipCardSounds, skipSounds, stampSounds } from "./data/sounds";
import { deal } from "./hooks/useCardDeal";
import { useSounds } from "../../shared/audio/useSounds";
import { beats, finale } from "./model/stampBoard";

const started: number[] = [];
const outputs: { disconnect: ReturnType<typeof vi.fn> }[] = [];
beforeEach(() => {
  started.length = outputs.length = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const source = () => ({ frequency: param(), connect() {}, stop() {}, start: (at: number) => started.push(at) });
  vi.stubGlobal("AudioContext", class {
    state = "running";
    currentTime = 0;
    sampleRate = 8;
    destination = {};
    addEventListener() {}
    removeEventListener() {}
    createBuffer() { return { getChannelData: () => new Float32Array(8) }; }
    createBufferSource = source;
    createOscillator = source;
    createGain() {
      const gain = { gain: param(), connect() {}, disconnect: vi.fn() };
      outputs.push(gain);
      return gain;
    }
  });
});
afterEach(() => vi.unstubAllGlobals());

it("소리를 켜면 모두 한 번씩 내고, 끄거나 화면을 나가면 바로 멈춘다", () => {
  const { rerender, unmount } = renderHook(({ sounds }) => useSounds(sounds), { initialProps: { sounds: undefined as typeof stampSounds | undefined } });
  expect(started).toEqual([]);
  rerender({ sounds: stampSounds });
  expect(started).toHaveLength(stampSounds.length);
  expect(outputs[0].disconnect).not.toHaveBeenCalled();
  rerender({ sounds: skipSounds });
  expect(outputs[0].disconnect).toHaveBeenCalled();
  expect(started).toHaveLength(stampSounds.length + skipSounds.length);
  unmount();
});

it("스탬프는 화면에서 찍히는 순간에 소리가 나고, 모든 소리는 움직임 안에서 끝난다", () => {
  expect(stampSounds.filter(({ at }) => at === beats.hit)).toHaveLength(2);
  for (const { at, length } of [...stampSounds, ...skipSounds]) expect(at + length).toBeLessThanOrEqual(beats.end);
  // 마지막 스탬프는 기판이 열리는 순간에 소리가 가장 크게 울린다.
  expect(lastSounds.some(({ at }) => at === finale.open)).toBe(true);
  for (const { at, length } of [...lastSounds, ...restoredSounds]) expect(at + length).toBeLessThanOrEqual(finale.end);
  // 카드가 뒤집힐 때와 NEW!가 나올 때 소리가 난다.
  for (const at of [deal.flip, deal.open]) expect(cardSounds.some((sound) => sound.at === at)).toBe(true);
  for (const { at, length } of [...cardSounds, ...skipCardSounds]) expect(at + length).toBeLessThanOrEqual(deal.open + 0.85);
});
