// @vitest-environment jsdom
import "../../../tests/explorationSession";
import { act, cleanup, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../../shared/navigation/paths";
import { games } from "../games";
import { Result } from "../games/pages/Result";
import { finish, setOpenAll, useGameStore } from "../progress";
import { notifyAchievements, takeAwards } from "./model/notifications";
import { Collection } from "./pages/Collection";

beforeEach(() => {
  const store = renderHook(useGameStore);
  act(() => store.result.current.update({ best: {}, plays: {}, highs: {}, feats: {}, runs: [] }));
  store.unmount();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  setOpenAll(false);
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
function result(id: string) {
  return render(<MemoryRouter initialEntries={[href.result(id)]}><Routes>
    <Route path={paths.result} element={<Result />} />
  </Routes></MemoryRouter>);
}

it("동시 달성 토스트는 한 번만 뜨고 도감에 2초 이상 보인 업적만 NEW가 사라진다", () => {
  vi.useFakeTimers();
  const score = { stars: 3, score: 700, unit: "m" };
  expect(finish(games[0], "first", score, notifyAchievements)).toBe(true);
  expect(finish(games[0], "first", score, notifyAchievements)).toBe(false);
  const page = result("first");
  advance(999);
  expect(screen.queryByText("업적 달성!")).toBeNull();
  advance(1);
  expect(screen.getByText("외 1개")).toBeTruthy();
  advance(3800);
  expect(screen.getByText("업적 달성!")).toBeTruthy();
  advance(200);
  expect(screen.queryByText("업적 달성!")).toBeNull();
  page.unmount();
  const revisit = result("first");
  advance(1200);
  expect(screen.queryByText("업적 달성!")).toBeNull();
  revisit.unmount();
  const visibility = new Map<Element, (ratio: number) => void>();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe(item: Element) {
      visibility.set(item, ratio => this.callback([{ intersectionRatio: ratio } as IntersectionObserverEntry], this as unknown as IntersectionObserver));
    }
    disconnect() {}
  });
  render(<MemoryRouter><Collection /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "업적 NEW" }));
  const first = screen.getByLabelText("첫 별 세 개 달성 NEW");
  expect(first.querySelector("button, a")).toBeNull();
  fireEvent.click(first);
  visibility.get(first)!(1);
  advance(1000);
  visibility.get(first)!(0);
  advance(2000);
  expect(screen.getByLabelText("첫 별 세 개 달성 NEW")).toBeTruthy();
  visibility.get(first)!(1);
  advance(2000);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByLabelText("첫 별 세 개 달성")).toBeTruthy();
  expect(screen.getByText("업적").hasAttribute("data-new")).toBe(true);
  const fresh = screen.getByLabelText("지구 적응기 달성 NEW");
  expect(within(fresh).getByText("지구 적응기")).toBeTruthy();
  visibility.get(fresh)!(0.5);
  advance(2000);
  expect(screen.getByText("업적").hasAttribute("data-new")).toBe(false);
  expect(screen.getByLabelText("지구 적응기 달성")).toBeTruthy();
  act(() => { expect(finish(games[0], "replay", score, notifyAchievements)).toBe(true); });
  expect(takeAwards("replay")).toBeUndefined();
});

it("자유 모드는 제외하고 실패한 판도 누적 업적을 알린 뒤 4초 후 사라진다", () => {
  vi.useFakeTimers();
  setOpenAll(true);
  finish(games[0], "free", { stars: 3, score: 1500, unit: "m" }, notifyAchievements);
  expect(takeAwards("free")).toBeUndefined();
  setOpenAll(false);
  const loss = { stars: 0, score: 10, unit: "m" };
  for (let i = 0; i < 6; i++) finish(games[1], "try-" + i, loss);
  finish(games[1], "loss", loss, notifyAchievements);
  result("loss");
  advance(1000);
  expect(screen.getByText("서울살이 일주일")).toBeTruthy();
  advance(3800);
  advance(200);
  expect(screen.queryByText("업적 달성!")).toBeNull();
});

it("토스트는 위로 밀면 닫히고, 덜 밀면 남고, 누르면 그 업적이 도감에서 열린다", () => {
  vi.useFakeTimers();
  const scrolled: Element[] = [];
  vi.stubGlobal("IntersectionObserver", undefined);
  Element.prototype.scrollIntoView = function () { scrolled.push(this); };
  function open(id: string) {
    const store = renderHook(useGameStore);
    act(() => store.result.current.update({ best: {}, plays: {}, highs: {}, feats: {}, runs: [] }));
    store.unmount();
    finish(games[0], id, { stars: 3, score: 700, unit: "m" }, notifyAchievements);
    render(<MemoryRouter initialEntries={[href.result(id)]}><Routes>
      <Route path={paths.result} element={<Result />} />
      <Route path={paths.collection} element={<Collection />} />
    </Routes></MemoryRouter>);
    advance(1000);
    return screen.getByText("업적 달성!").closest("a")!;
  }
  // jsdom에는 PointerEvent가 없어 마우스 이벤트에 포인터 정보를 붙인다.
  function pointer(target: Element, type: string, clientY: number) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientY });
    fireEvent(target, Object.assign(event, { pointerId: 1, isPrimary: true }));
  }

  const toast = open("swipe");
  pointer(toast, "pointerdown", 40);
  advance(6000);
  expect(screen.getByText("업적 달성!")).toBeTruthy();
  pointer(toast, "pointermove", 26);
  expect(toast.style.getPropertyValue("--toast-drag")).toBe("-14px");
  pointer(toast, "pointerup", 26);
  fireEvent.click(toast, { detail: 1 });
  expect(toast.style.getPropertyValue("--toast-drag")).toBe("");
  expect(screen.getByText("업적 달성!")).toBeTruthy();
  pointer(toast, "pointerdown", 40);
  pointer(toast, "pointermove", 5);
  pointer(toast, "pointerup", 5);
  fireEvent.click(toast, { detail: 1 });
  expect(toast.hasAttribute("data-leaving")).toBe(true);
  advance(200);
  expect(screen.queryByText("업적 달성!")).toBeNull();
  expect(screen.getByRole("region", { name: /끝없는 남산/ })).toBeTruthy();
  cleanup();

  const link = open("tap");
  pointer(link, "pointerdown", 40);
  pointer(link, "pointerup", 41);
  fireEvent.click(link, { detail: 1 });
  const award = screen.getByLabelText("첫 별 세 개 달성 NEW");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(award);
  expect(scrolled.at(-1)).toBe(award);
});

it("아이템 해금 창이 닫힐 때까지 기다리고 과거 달성분은 다시 알리지 않는다", () => {
  vi.useFakeTimers();
  finish(games[0], "old", { stars: 1, score: 300, unit: "m" });
  finish(games[1], "unlock", { stars: 3, score: 7000, unit: "점" }, notifyAchievements);
  result("unlock");
  advance(4000);
  expect(screen.queryByText("업적 달성!")).toBeNull();
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  advance(250);
  expect(screen.getByText("첫 별 세 개")).toBeTruthy();
  expect(screen.getByText("외 1개")).toBeTruthy();
});
