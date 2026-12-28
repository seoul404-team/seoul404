// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { settleScreenFonts } from "./useScreenFonts";

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(document, "fonts");
});

function prepare() {
  vi.useFakeTimers();
  const shell = document.createElement("div");
  const fonts = { ready: Promise.resolve() };
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  const cleanup = settleScreenFonts(shell);
  // 마운트 이후 첫 레이아웃에서 비로소 글꼴 요청이 생기는 경우
  let resolve!: () => void;
  fonts.ready = new Promise<void>(done => { resolve = done; });
  vi.advanceTimersToNextFrame();
  return { shell, loading: { promise: fonts.ready, resolve }, cleanup };
}

it("첫 레이아웃에서 요청된 글꼴이 준비된 뒤 한 번만 표시한다", async () => {
  const { shell, loading } = prepare();
  await Promise.resolve();
  expect(shell.dataset.fontsPending).toBe("");
  loading.resolve();
  await loading.promise;
  expect(shell.dataset.fontsPending).toBeUndefined();
  vi.runAllTimers();
  expect(shell.dataset.fontsFallback).toBeUndefined();
});

it("응답이 늦으면 대체 글꼴로 표시하고 응답이 와도 현재 화면을 다시 바꾸지 않는다", async () => {
  const { shell, loading } = prepare();
  vi.advanceTimersByTime(2500);
  expect(shell.dataset.fontsPending).toBeUndefined();
  expect(shell.dataset.fontsFallback).toBe("");
  loading.resolve();
  await loading.promise;
  expect(shell.dataset.fontsFallback).toBe("");
});

it("화면이 사라지면 늦은 응답과 대기 타이머를 무시한다", async () => {
  const { shell, loading, cleanup } = prepare();
  cleanup?.();
  vi.runAllTimers();
  loading.resolve();
  await loading.promise;
  expect(shell.dataset.fontsPending).toBeUndefined();
  expect(shell.dataset.fontsFallback).toBeUndefined();
});

it("이미 준비된 화면으로 전환할 때는 가리거나 기다리지 않는다", () => {
  const panel = document.createElement("div");
  Object.defineProperty(document, "fonts", { configurable: true, value: { status: "loaded" } });
  const ready = vi.fn();
  settleScreenFonts(panel, false, ready);
  expect(ready).toHaveBeenCalledOnce();
  expect(panel.dataset.fontsPending).toBeUndefined();
});

it("새 화면으로 넘어간 뒤에는 이전 화면의 요청이 완료돼도 표시하지 않는다", async () => {
  vi.useFakeTimers();
  const panel = document.createElement("div");
  const ready = vi.fn();
  const fonts = { status: "loading", ready: Promise.resolve() };
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  const cancel = settleScreenFonts(panel, false, ready);
  vi.advanceTimersToNextFrame();
  cancel?.();
  await fonts.ready;
  expect(ready).not.toHaveBeenCalled();
  expect(panel.dataset.fontsPending).toBeUndefined();
});
