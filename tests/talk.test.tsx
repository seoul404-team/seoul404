// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { stories } from "../src/features/story/data/stories";

const lines = stories[0].length;
const step = () => document.querySelector(".st-box small")!.textContent!.split(" / ")[0];
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function open() {
  const { Talk } = await import("../src/features/story");
  const done = vi.fn();
  render(<Talk chapter={1} color={0} language="한국어" sound={false} onDone={done} />);
  return done;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("대사가 저절로 끝까지 넘어가고 마지막에서는 누를 때까지 기다린다", async () => {
  const done = await open();
  expect(step()).toBe("1");
  for (let i = 0; i < lines * 20; i++) await wait(1000);
  expect(step()).toBe(String(lines));
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(document.querySelector(".st-box")!);
  expect(done).toHaveBeenCalledOnce();
});

it("자동을 끄면 누를 때만 넘어가고, 다음 대사에서도 꺼진 채로 둔다", async () => {
  await open();
  fireEvent.click(screen.getByRole("button", { name: "자동", pressed: true }));
  await wait(60000);
  expect(step()).toBe("1");
  fireEvent.click(document.querySelector(".st-box")!);
  expect(step()).toBe("2");
  cleanup();
  await open();
  expect(screen.getByRole("button", { name: "자동", pressed: false })).toBeTruthy();
});
