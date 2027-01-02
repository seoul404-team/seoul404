// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { pitch } from "../../shared/audio/useMusic";
import { useGameStore } from "../progress";
import { cardSounds, openSound, printing, recapSong, reveal, turnSound } from "./data/recapSounds";
import { Recap } from "./pages/Recap";

const started: { from: number; at: number }[] = [];
let now = 0;

beforeEach(() => {
  vi.useFakeTimers();
  started.length = now = 0;
  const param = () => ({
    value: 0, setValueAtTime(value: number) { this.value = value; }, linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {},
  });
  const node = () => ({ gain: param(), frequency: param(), delayTime: param(), connect() {}, disconnect() {} });
  const source = () => {
    const made = { ...node(), stop() {}, start(at: number) { started.push({ from: made.frequency.value, at }); } };
    return made;
  };
  vi.stubGlobal("AudioContext", class {
    state = "running";
    get currentTime() { return now; }
    sampleRate = 8;
    destination = {};
    addEventListener() {}
    removeEventListener() {}
    createBuffer() { return { getChannelData: () => new Float32Array(8) }; }
    createBufferSource = source;
    createOscillator = source;
    createGain = node;
    createBiquadFilter = node;
    createDelay = node;
  });
});
afterEach(() => {
  cleanup();
  setSound(true);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setSound(sound: boolean) {
  const { result, unmount } = renderHook(useGameStore);
  act(() => result.current.update({ sound }));
  unmount();
}
const open = () => render(<RouterProvider router={createMemoryRouter([{ path: "*", element: <Recap /> }])} />);
const pass = (seconds: number) => {
  for (let time = 0; time < seconds; time += 0.25) {
    now += 0.25;
    act(() => void vi.advanceTimersByTime(250));
  }
};

it("음 이름을 높이로 바꾼다", () => {
  expect(pitch("A4")).toBeCloseTo(440);
  expect(pitch("F#4")).toBeCloseTo(369.99, 1);
  expect(pitch("C6")).toBeCloseTo(1046.5, 1);
});

it("음악은 순서대로 울리고 빈틈없이 처음으로 이어진다", () => {
  const { sounds, length } = recapSong;
  expect(sounds.every((sound, i) => sound.at >= (sounds[i - 1]?.at ?? 0) && sound.at < length && Number.isFinite(sound.from))).toBe(true);
  open();
  pass(length + 1);
  const kicks = started.filter(({ from }) => from === 150).map(({ at }) => at);
  expect(kicks.length).toBeGreaterThan(64);
  kicks.slice(1).forEach((at, i) => expect(at - kicks[i]).toBeCloseTo(60 / 126));
});

it("화면을 나가면 더 내지 않는다", () => {
  const { unmount } = open();
  unmount();
  const count = started.length;
  pass(3);
  expect(started).toHaveLength(count);
});

it("상자를 열 때와 카드를 넘길 때 다른 소리를 내고, 넘겨도 음악을 다시 시작하지 않는다", () => {
  open();
  const count = started.length;
  fireEvent.click(screen.getByRole("button", { name: "다음" }));
  expect(started.slice(count).map(({ from }) => from)).toEqual([openSound.from]);
  fireEvent.click(screen.getByRole("button", { name: "이전" }));
  expect(started.slice(count).map(({ from }) => from)).toEqual([openSound.from, turnSound.from]);
  // 첫 장에서 더 뒤로 갈 수 없으면 소리도 없다.
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(started).toHaveLength(count + 2);
});

it("소리를 끄면 음악도 효과음도 없다", () => {
  setSound(false);
  open();
  fireEvent.click(screen.getByRole("button", { name: "다음" }));
  pass(2);
  expect(started).toEqual([]);
});

it("영수증 소리는 인쇄가 끝날 때 멎고, 짜잔은 유형이 나타날 때 난다", () => {
  for (const { at, length } of cardSounds.receipt!) expect(at + length).toBeLessThanOrEqual(printing.length);
  expect(Math.min(...cardSounds.type!.map(({ at }) => at))).toBe(reveal);
});
