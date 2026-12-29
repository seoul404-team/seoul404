// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { popoColors } from "../../../shared/assets/popo";
import { useGameStore } from "../../progress";
import { Guide } from "./Guide";
import { GuideList } from "./GuideList";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function prepareCardScroll() {
  const picks = screen.getByRole("navigation", { name: "동네 추천 가이드" });
  Object.defineProperties(picks, { clientWidth: { value: 390 }, scrollWidth: { value: 883 } });
  vi.useFakeTimers({ toFake: ["performance", "requestAnimationFrame", "cancelAnimationFrame"] });
  return picks;
}

it("상세 배경에 가이드 목록의 가로·세로 스크롤과 필터를 유지한다", async () => {
  const router = createMemoryRouter([
    { path: paths.guides, element: <main><GuideList /></main> },
    { path: paths.guide, element: <Guide /> },
  ], { initialEntries: [paths.guides] });
  render(<RouterProvider router={router} />);

  fireEvent.click(screen.getByRole("button", { name: "쇼핑·결제" }));
  screen.getByRole("main").scrollTop = 110;
  screen.getByRole("navigation", { name: "동네 추천 가이드" }).scrollLeft = 90;
  fireEvent.click(screen.getByRole("link", { name: /계산하기.*4스텝/ }));

  const detail = await screen.findByRole("dialog", { name: "시장에서 현금 내기" });
  expect(router.state.location.pathname).toBe(href.guide("cash"));
  const underlay = document.querySelector(".tv-guides[aria-hidden]");
  expect(underlay?.parentElement?.scrollTop).toBe(110);
  expect(underlay?.querySelector(".tv-picks")?.scrollLeft).toBe(90);
  expect(detail.querySelectorAll('img[src*="/guide-cash-"]')).toHaveLength(5);
  fireEvent.click(within(detail).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "쇼핑·결제", pressed: true });
  router.dispose();
});

it("목록에서 시작한 세로 휠이 추천 카드 위를 지나도 가로 위치를 유지한다", () => {
  const router = visit(paths.guides);
  const picks = prepareCardScroll();
  const card = within(picks).getAllByRole("link")[0];
  const wheel = { deltaY: -80, clientX: 180, clientY: 200 };
  picks.scrollLeft = 290;
  fireEvent.wheel(screen.getByRole("heading", { name: /전체 가이드/ }), wheel);
  expect(fireEvent.wheel(card, wheel)).toBe(true);
  expect(fireEvent.wheel(card, wheel)).toBe(true);
  expect(picks.scrollLeft).toBe(290);
  expect(fireEvent.wheel(card, { ...wheel, clientY: 230 })).toBe(false);
  vi.advanceTimersByTime(300);
  expect(picks.scrollLeft).toBe(210);
  router.dispose();
});

it("가이드 카드의 연속 휠 입력을 프레임마다 나눠 이동하고 목표 거리까지 누적한다", () => {
  const router = visit(paths.guides);
  const picks = prepareCardScroll();
  fireEvent.wheel(picks, { deltaY: 120 });
  vi.advanceTimersByTime(16);
  expect(picks.scrollLeft).toBeGreaterThan(0);
  expect(picks.scrollLeft).toBeLessThan(120);
  fireEvent.wheel(picks, { deltaY: 80 });
  vi.advanceTimersByTime(300);
  expect(picks.scrollLeft).toBe(200);
  fireEvent.wheel(picks, { deltaY: 500 });
  vi.advanceTimersByTime(32);
  expect(picks.scrollLeft).toBeLessThan(493);
  expect(fireEvent.wheel(picks, { deltaY: 80 })).toBe(false);
  vi.advanceTimersByTime(300);
  expect(picks.scrollLeft).toBe(493);
  expect(fireEvent.wheel(picks, { deltaY: 80 })).toBe(true);
  router.dispose();
});

it("추천 가이드는 포포 기본색과 진한 동색을 함께 사용한다", () => {
  const router = createMemoryRouter([{ path: paths.guides, element: <GuideList /> }], { initialEntries: [paths.guides] });
  const { result } = renderHook(useGameStore);
  const original = result.current.state.color;
  render(<RouterProvider router={router} />);
  const label = screen.getByText("남산 추천 가이드");
  expect(label.querySelector(".tv-guide-pin")).toBeTruthy();
  try {
    popoColors.forEach(({ chip, ink }, color) => {
      act(() => result.current.update({ color }));
      expect(label.style.getPropertyValue("--popo-ink")).toBe(ink);
      expect(label.style.getPropertyValue("--popo-accent")).toBe(chip);
    });
  } finally {
    act(() => result.current.update({ color: original }));
    router.dispose();
  }
});

function visit(pathname: string, area?: string) {
  const router = createMemoryRouter([
    { path: paths.guides, element: <GuideList /> },
    { path: paths.guide, element: <Guide /> },
  ], { initialEntries: [{ pathname, state: { area } }] });
  render(<RouterProvider router={router} />);
  return router;
}

it("기본 추천은 남산의 시장, 역, 식당 순이며 각 가이드의 실제 단계와 연습 게임에 연결된다", async () => {
  const router = visit(paths.guides);
  const cards = () => within(screen.getByRole("navigation", { name: "동네 추천 가이드" }));
  const cases = [
    ["cash", "시장에서 현금 내기", "해방촌 신흥시장", 4, "2-1 시장 카드 뒤집기"],
    ["subway", "지하철 타기", "명동역", 3, "막차 잡기"],
    ["kiosk", "키오스크로 주문하기", "메뉴 선택부터 결제까지", 5, "2-2 한강 라면"],
  ] as const;
  expect(cards().getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(cases.map(([id]) => href.guide(id)));
  for (const [id, name, caption, count, game] of cases) {
    fireEvent.click(cards().getByRole("link", { name: name + " " + caption }));
    const dialog = within(await screen.findByRole("dialog", { name }));
    expect(router.state.location.pathname).toBe(href.guide(id));
    expect(dialog.getAllByRole("heading", { level: 2 })).toHaveLength(count);
    expect(dialog.getByRole("link", { name: /게임으로 연습해 봐요/ }).textContent).toContain(game);
    fireEvent.click(dialog.getByRole("button", { name: "뒤로" }));
    await screen.findByRole("heading", { name: "여행 가이드" });
  }
  router.dispose();
});

it("망원동에서 검색한 교통카드 안내를 닫아도 검색어와 동네별 추천을 유지한다", async () => {
  const router = visit(paths.guides, "mangwon");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "일회용" } });
  fireEvent.click(await screen.findByRole("link", { name: /교통카드 사기.*5스텝/ }));
  const dialog = await screen.findByRole("dialog", { name: "일회용 교통카드 사기" });
  expect(within(dialog).getByRole("link", { name: /게임으로 연습해 봐요/ }).querySelector("img")?.src).toContain("guide-subway-2.webp");
  fireEvent.keyDown(dialog, { key: "Escape" });
  await screen.findByDisplayValue("일회용");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect(screen.getByRole("link", { name: /망원역/ }).getAttribute("href")).toBe(href.guide("subway"));
  router.dispose();
});

it("지하철 가이드를 직접 연 뒤 닫으면 남산 기준 목록을 표시한다", async () => {
  const router = visit(href.guide("subway"));
  const dialog = await screen.findByRole("dialog", { name: "지하철 타기" });
  fireEvent.click(within(dialog).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("heading", { name: "여행 가이드" });
  expect(router.state.location.pathname).toBe(paths.guides);
  expect(screen.getByRole("link", { name: /명동역/ }).getAttribute("href")).toBe(href.guide("subway"));
  router.dispose();
});

it("버스 안내는 정류장부터 하차 태그까지 여섯 삽화를 보여준다", async () => {
  const router = visit(href.guide("bus"));
  const dialog = await screen.findByRole("dialog", { name: "버스 타기" });
  expect(Array.from(dialog.querySelectorAll("section img"), image => image.getAttribute("src")))
    .toEqual([1, 2, 3, 4, 5, 6].map(n => "/v8/confirmed/guide-bus-" + n + ".webp"));
  expect(within(dialog).queryByText("공식 안내")).toBeNull();
  expect(dialog.querySelector("aside img")?.getAttribute("src")).toContain("guide-professor");
  expect(within(dialog).getByText(/인식음을 확인하고/)).toBeTruthy();
  router.dispose();
});

it.each(["가로바", "바깥 영역", "Esc"])("긴급 연락처를 %s로 닫아도 가이드 목록과 검색 상태가 유지된다", async method => {
  const router = visit(paths.guides, "mangwon");
  fireEvent.click(screen.getByRole("button", { name: "긴급" }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "병원" } });
  const list = screen.getByRole("article");
  list.scrollTop = 120;
  const entry = router.state.location;
  fireEvent.click(screen.getByRole("button", { name: "긴급 연락처" }));
  const panel = await screen.findByRole("dialog", { name: "긴급 연락처" });
  expect(router.state.location).toBe(entry);
  expect(within(panel).getByText("112")).toBeTruthy();
  if (method === "가로바") fireEvent.click(within(panel).getByRole("button", { name: "긴급 연락처 닫기" }));
  if (method === "바깥 영역") fireEvent.click(panel);
  if (method === "Esc") fireEvent(panel, new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(router.state.location).toBe(entry);
  expect(screen.getByRole("article")).toBe(list);
  expect(list.scrollTop).toBe(120);
  expect(screen.getByDisplayValue("병원")).toBeTruthy();
  expect(screen.getByRole("button", { name: "긴급", pressed: true })).toBeTruthy();
  router.dispose();
});

it("긴급 가이드 상세의 Esc는 연락처만 닫고 읽던 상세 화면을 유지한다", async () => {
  const router = visit(href.guide("ambulance"));
  const guide = screen.getByRole("dialog", { name: "구급차 부르기" });
  fireEvent.click(within(guide).getByRole("button", { name: "긴급 연락처" }));
  const panel = screen.getByRole("dialog", { name: "긴급 연락처" });
  fireEvent.keyDown(panel, { key: "Escape" });
  fireEvent(panel, new Event("cancel", { cancelable: true }));
  expect(screen.getByRole("dialog", { name: "구급차 부르기" })).toBe(guide);
  expect(router.state.location.pathname).toBe(href.guide("ambulance"));
  router.dispose();
});
