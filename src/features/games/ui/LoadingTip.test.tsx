// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { languages } from "../../../shared/i18n";
import { popoColors } from "../../../shared/assets/popo";
import { loadingTips } from "../data/loadingTips";
import { drawLoadingTip } from "../model/loadingTips";
import { LoadingTip } from "./LoadingTip";

const key = "seoul404:loading-tips:v1";
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.removeItem(key);
});

it("네 언어 모두 24종이고 한 바퀴 경계에서도 포포 자세가 연속되지 않는다", () => {
  expect(loadingTips).toHaveLength(24);
  for (const index of languages.keys()) {
    const messages = loadingTips.map(tip => tip.text[index].trim());
    expect(messages).not.toContain("");
    expect(new Set(messages).size).toBe(24);
  }
  let previous;
  for (let round = 0; round < 10; round++) {
    const seen = new Set();
    for (const _ of loadingTips) {
      const tip = drawLoadingTip();
      expect(tip.pose).not.toBe(previous);
      previous = tip.pose;
      seen.add(tip);
    }
    expect(seen.size).toBe(24);
  }
});

it("빨리 준비되거나 탭이 숨겨지면 건너뛰고 실제 표시할 때 한 번만 기록한다", () => {
  vi.useFakeTimers();
  const fast = render(<LoadingTip language="한국어" />);
  advance(799);
  fast.unmount();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  render(<LoadingTip language="한국어" />);
  advance(1200);
  expect(localStorage.getItem(key)).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("");
  hidden.mockReturnValue(false);
  act(() => { document.dispatchEvent(new Event("visibilitychange")); });
  advance(3000);
  expect(screen.getByText("알고 있었냥?")).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!)).toHaveLength(1);
});

it.each(languages)("저장된 마지막 한 장의 문구와 색상, 자세를 유지한다 (%s)", language => {
  vi.useFakeTimers();
  const poses = new Set(loadingTips.map(tip => tip.pose));
  expect(poses.size).toBe(11);
  expect(new Set(loadingTips.map(tip => tip.pose + tip.color)).size).toBe(24);
  for (const [index, { pose, color }] of loadingTips.entries()) {
    localStorage.setItem(key, JSON.stringify(loadingTips.map((_, i) => i).filter(i => i !== index)));
    const page = render(<LoadingTip language={language} />);
    advance(800);
    expect(screen.getByText(loadingTips[index].text[languages.indexOf(language)])).toBeTruthy();
    const art = page.container.querySelector('[data-pose="' + pose + '"]')!;
    expect(art.querySelector("svg")?.getAttribute("viewBox")).toMatch(/^40 \d+ 168 144$/);
    expect(art.querySelector('path[fill="' + popoColors[color].body + '"]')).toBeTruthy();
    page.unmount();
  }
});

it("저장된 순서가 손상되거나 저장할 수 없어도 팁을 계속 표시한다", () => {
  localStorage.setItem(key, "invalid");
  expect(loadingTips).toContain(drawLoadingTip());
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  expect(new Set(Array.from({ length: 23 }, drawLoadingTip)).size).toBe(23);
});
