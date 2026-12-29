// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { settleScreenFonts } from "./useScreenFonts";

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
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

it("응답이 늦으면 입력을 열고 나중에 도착할 화면 글꼴을 강제로 덮어쓰지 않는다", async () => {
  const { shell, loading } = prepare();
  vi.advanceTimersByTime(2500);
  expect(shell.dataset.fontsPending).toBeUndefined();
  expect(shell.dataset.fontsFallback).toBeUndefined();
  loading.resolve();
  await loading.promise;
  expect(shell.dataset.fontsFallback).toBeUndefined();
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

function screenWithText() {
  const shell = document.body.appendChild(document.createElement("div"));
  const label = shell.appendChild(document.createElement("span"));
  label.textContent = "기지";
  label.style.fontWeight = "600";
  label.style.fontFamily = "Paperlogy";
  vi.spyOn(label, "getClientRects").mockReturnValue([new DOMRect(0, 0, 40, 16)] as unknown as DOMRectList);
  return shell;
}

it("이전 화면의 글꼴 요청이 남아 있어도 기지의 글자가 준비됐으면 바로 표시한다", () => {
  const check = vi.fn(() => true);
  Object.defineProperty(document, "fonts", { configurable: true, value: Object.assign([{ family: '"Paperlogy"', status: "loading" }], { status: "loading", check }) });
  const shell = screenWithText();
  const ready = vi.fn();
  settleScreenFonts(shell, false, ready);
  expect(check).toHaveBeenCalledWith(expect.stringContaining("600"), "기지");
  expect(ready).toHaveBeenCalledOnce();
  expect(shell.dataset.fontsPending).toBeUndefined();
});

it("새 화면이 쓰는 글꼴은 기다리고 준비된 순간 다른 글꼴보다 먼저 표시한다", async () => {
  vi.useFakeTimers();
  let finishNeeded!: () => void;
  let finishUnrelated!: () => void;
  const needed = new Promise<void>(resolve => { finishNeeded = resolve; });
  const unrelated = new Promise<void>(resolve => { finishUnrelated = resolve; });
  const faces = [
    { family: "Paperlogy", status: "loading", loaded: needed },
    { family: "Room Extra", status: "loading", loaded: unrelated },
  ];
  const check = vi.fn().mockReturnValue(false);
  Object.defineProperty(document, "fonts", { configurable: true, value: Object.assign(faces, {
    status: "loading", check, ready: Promise.all([needed, unrelated]),
  }) });
  const shell = screenWithText();
  const ready = vi.fn();
  settleScreenFonts(shell, false, ready);
  vi.advanceTimersToNextFrame();
  expect(shell.dataset.fontsPending).toBe("");
  expect(ready).not.toHaveBeenCalled();
  check.mockReturnValue(true);
  finishNeeded();
  await needed;
  expect(shell.dataset.fontsPending).toBeUndefined();
  finishUnrelated();
  await unrelated;
  expect(ready).toHaveBeenCalledOnce();
});

it("배경 요청만 남았으면 중국어 보조 글꼴까지 기다리지 않는다", () => {
  const check = vi.fn().mockReturnValue(false);
  const background = [{ family: "Room JP", status: "loading" }];
  Object.defineProperty(document, "fonts", { configurable: true, value: Object.assign(background, {
    status: "loading", check,
  }) });
  const shell = screenWithText();
  const title = shell.querySelector("span")!;
  title.style.fontFamily = '"Room SC", "Noto Sans SC Variable", sans-serif';
  title.textContent = "基地";
  const ready = vi.fn();
  settleScreenFonts(shell, false, ready);
  expect(ready).toHaveBeenCalledOnce();
  expect(check).not.toHaveBeenCalled();
  expect(shell.dataset.fontsPending).toBeUndefined();
});
