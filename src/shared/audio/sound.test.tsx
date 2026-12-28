// @vitest-environment jsdom
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { endingSounds } from "../../features/ending/data/endingSounds";
import { introSounds } from "../../features/onboarding/data/introSounds";
import { Film } from "../ui/Film";

let frames: FrameRequestCallback[] = [];
const started: number[] = [];

beforeEach(() => {
  frames = [];
  started.length = 0;
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => frames.push(fn));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const param = { setValueAtTime(value: number) { this.value = value; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 0 };
  vi.stubGlobal("AudioContext", class {
    state = "running";
    currentTime = 0;
    destination = {};
    createGain() { return { gain: { ...param }, connect() {}, disconnect() {} }; }
    createOscillator() {
      const frequency = { ...param };
      return { frequency, connect() {}, start() { started.push(frequency.value); }, stop() {} };
    }
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function playTo(video: HTMLVideoElement, seconds: number) {
  video.currentTime = seconds;
  act(() => frames.splice(0).forEach((fn) => fn(0)));
}

it("영상이 소리 나는 장면을 지날 때 한 번만 소리를 내고, 소리를 끄면 내지 않는다", () => {
  const sounds = [{ at: 1, from: 440, length: 0.1, volume: 0.1 }, { at: 5, from: 880, length: 0.1, volume: 0.1 }];
  const film = (list?: typeof sounds) => <Film src="/a" still="/a.webp" label="영상" onEnd={() => {}} sounds={list} />;
  const { container, rerender, unmount } = render(film(sounds));
  const video = container.querySelector("video")!;
  playTo(video, 0.9);
  expect(started).toEqual([]);
  playTo(video, 1.02);
  playTo(video, 1.04);
  expect(started).toEqual([440]);
  playTo(video, 9);
  expect(started).toEqual([440]);
  rerender(film());
  expect(frames).toEqual([]);
  unmount();
});

it("효과음은 모두 영상 길이 안에서 끝난다", () => {
  for (const [sounds, length] of [[introSounds, 15], [endingSounds, 16.34]] as const)
    for (const sound of sounds) expect(sound.at + sound.length, `${sound.at}초`).toBeLessThanOrEqual(length);
});
