// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { compile } from "sass";
import { afterEach, expect, it, vi } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { Guide } from "./Guide";
import { GuideList } from "./GuideList";
import { guides } from "../data/guides";
import { guideActions, relatedGuides } from "../data/guideLinks";
import { guideCopy } from "../data/guideCopy";

it("각 가이드에서 다른 가이드 두 개를 추천하고 실행 버튼을 번역한다", () => {
  for (const guide of guides) {
    const ids = relatedGuides(guide.id).map(item => item.id);
    expect(new Set(ids).size).toBe(2);
    expect(ids).not.toContain(guide.id);
  }
  for (const language of ["English", "日本語", "中文"]) {
    const { tr } = guideCopy(language);
    for (const action of Object.values(guideActions)) {
      expect(tr(action!.label)).not.toMatch(/[가-힣]/);
    }
  }
});

it("약국 외부 링크를 제공하고 관련 가이드에서 뒤로 가면 약국으로 돌아온다", async () => {
  const router = createMemoryRouter([{ path: paths.guide, element: <Guide /> }], {
    initialEntries: [href.guide("pharmacy")],
  });
  render(<RouterProvider router={router} />);
  const action = screen.getByRole("link", { name: /주변 약국 찾기/ });
  expect(action.getAttribute("href")).toBe("https://www.e-gen.or.kr/egen/search_pharmacy.do");
  expect(action.getAttribute("target")).toBe("_blank");
  fireEvent.click(screen.getByRole("link", { name: "아플 때 병원 찾기" }));
  await screen.findByRole("dialog", { name: "아플 때 병원 찾기" });
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByRole("dialog", { name: "문 연 약국 찾기" });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function prepareCardScroll() {
  const picks = screen.getByRole("navigation", { name: "추천 가이드" });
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
  screen.getByRole("navigation", { name: "추천 가이드" }).scrollLeft = 90;
  fireEvent.click(screen.getByRole("link", { name: /계산하기/ }));

  const detail = await screen.findByRole("dialog", { name: "시장에서 현금 내기" });
  expect(router.state.location.pathname).toBe(href.guide("cash"));
  const underlay = document.querySelector(".tv-guides[aria-hidden]");
  expect(underlay?.parentElement?.scrollTop).toBe(110);
  expect(underlay?.querySelector(".tv-picks")?.scrollLeft).toBe(90);
  expect(detail.querySelectorAll('img[src*="/guide-cash-"]')).toHaveLength(4);
  fireEvent.click(within(detail).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "쇼핑·결제", pressed: true });
  router.dispose();
});

it("가이드 목록을 일곱 개씩 나누고 상세에서 돌아와도 페이지를 유지한다", async () => {
  const router = visit(paths.guides);
  const rows = () => document.querySelectorAll(".tv-guides:not([aria-hidden]) .tv-guide-item");
  expect(rows()).toHaveLength(7);
  const first = rows()[0].getAttribute("href");
  fireEvent.click(screen.getByRole("link", { name: "2페이지" }));
  await screen.findByRole("link", { name: "2페이지", current: "page" });
  expect(rows()).toHaveLength(7);
  expect(rows()[0].getAttribute("href")).not.toBe(first);
  fireEvent.click(rows()[0]);
  const detail = await screen.findByRole("dialog");
  fireEvent.click(within(detail).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("link", { name: "2페이지", current: "page" });
  fireEvent.click(screen.getByRole("button", { name: "긴급" }));
  await screen.findByRole("button", { name: "긴급", pressed: true });
  expect(screen.queryByRole("link", { name: "2페이지", current: "page" })).toBeNull();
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

it("고른 분류에 맞춰 목록 제목이 바뀐다", async () => {
  const router = visit(paths.guides);
  expect(screen.getByRole("heading", { name: "추천 가이드" })).toBeTruthy();
  for (const type of ["교통", "식당", "쇼핑·결제", "생활", "긴급", "전체"]) {
    fireEvent.click(screen.getByRole("button", { name: type }));
    const count = type === "전체" ? guides.length : guides.filter(guide => guide.type === type).length;
    expect(await screen.findByRole("heading", { name: `${type} 가이드 ${count}` })).toBeTruthy();
    for (const language of ["English", "日本語", "中文"] as const) {
      expect(guideCopy(language).tr(type + " 가이드")).not.toMatch(/[가-힣]/);
    }
  }
  router.dispose();
});

function visit(pathname: string) {
  const router = createMemoryRouter([
    { path: paths.guides, element: <GuideList /> },
    { path: paths.guide, element: <Guide /> },
  ], { initialEntries: [pathname] });
  render(<RouterProvider router={router} />);
  return router;
}

it("시장, 역, 식당 추천은 각 단계 다음에 관련 가이드 두 개를 보여준다", async () => {
  const router = visit(paths.guides);
  const cards = () => within(screen.getByRole("navigation", { name: "추천 가이드" }));
  const cases = [
    ["cash", "시장에서 현금 내기", "가격 확인과 거스름돈 받기", 4],
    ["subway", "지하철 타기", "노선 방향과 개찰구 이용", 3],
    ["kiosk", "키오스크로 주문하기", "메뉴 선택부터 결제까지", 5],
  ] as const;
  expect(cards().getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(cases.map(([id]) => href.guide(id)));
  for (const [id, name, caption, count] of cases) {
    fireEvent.click(cards().getByRole("link", { name: name + " " + caption }));
    const dialog = within(await screen.findByRole("dialog", { name }));
    expect(router.state.location.pathname).toBe(href.guide(id));
    const headings = dialog.getAllByRole("heading", { level: 2 });
    expect(headings).toHaveLength(count + 1);
    expect(headings.at(-1)?.textContent).toBe("함께 보면 좋은 가이드");
    expect(dialog.getAllByRole("link").map(link => link.getAttribute("href")))
      .toEqual(relatedGuides(id).map(item => href.guide(item.id)));
    expect(dialog.queryByText(/스텝/)).toBeNull();
    fireEvent.click(dialog.getByRole("button", { name: "뒤로" }));
    await screen.findByRole("heading", { name: "여행 가이드" });
  }
  router.dispose();
});

it("검색한 교통카드 안내를 닫아도 검색어와 추천을 유지한다", async () => {
  const router = visit(paths.guides);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "일회용" } });
  fireEvent.click(await screen.findByRole("link", { name: /교통카드 사기/ }));
  const dialog = await screen.findByRole("dialog", { name: "일회용 교통카드 사기" });
  fireEvent.keyDown(dialog, { key: "Escape" });
  await screen.findByDisplayValue("일회용");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect(within(screen.getByRole("navigation", { name: "추천 가이드" })).getByRole("link", { name: /지하철 타기/ }).getAttribute("href")).toBe(href.guide("subway"));
  router.dispose();
});

it("지하철 가이드를 직접 연 뒤 닫으면 목록을 표시한다", async () => {
  const router = visit(href.guide("subway"));
  const dialog = await screen.findByRole("dialog", { name: "지하철 타기" });
  fireEvent.click(within(dialog).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("heading", { name: "여행 가이드" });
  expect(router.state.location.pathname).toBe(paths.guides);
  expect(within(screen.getByRole("navigation", { name: "추천 가이드" })).getByRole("link", { name: /지하철 타기/ }).getAttribute("href")).toBe(href.guide("subway"));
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

it("여행 가이드에서도 긴급 연락처 소제목의 위 여백을 유지한다", async () => {
  const router = visit(paths.guides);
  const style = document.createElement("style");
  style.textContent = compile("src/app/styles/index.scss").css;
  document.head.append(style);
  try {
    fireEvent.click(screen.getByRole("button", { name: "긴급 연락처" }));
    const panel = await screen.findByRole("dialog", { name: "긴급 연락처" });
    const headings = within(panel).getAllByRole("heading", { level: 2 });
    expect(headings.map(h => getComputedStyle(h).marginTop)).toEqual(["20px", "20px", "20px"]);
  } finally {
    style.remove();
    router.dispose();
  }
});

it.each(["가로바", "바깥 영역", "Esc"])("긴급 연락처를 %s로 닫아도 가이드 목록과 검색 상태가 유지된다", async method => {
  const router = visit(paths.guides);
  fireEvent.click(screen.getByRole("button", { name: "긴급" }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "병원" } });
  const list = screen.getByRole("article");
  list.scrollTop = 120;
  const entry = router.state.location;
  fireEvent.click(screen.getByRole("button", { name: "긴급 연락처" }));
  const panel = await screen.findByRole("dialog", { name: "긴급 연락처" });
  expect(router.state.location.pathname).toBe(entry.pathname);
  expect(router.state.location.state.guideOverlayKey).toBe(entry.key);
  expect(within(panel).getByText("112")).toBeTruthy();
  if (method === "가로바") fireEvent.click(within(panel).getByRole("button", { name: "긴급 연락처 닫기" }));
  if (method === "바깥 영역") fireEvent.click(panel);
  if (method === "Esc") fireEvent(panel, new Event("cancel", { cancelable: true }));
  await act(async () => {});
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(router.state.location).toBe(entry);
  expect(screen.getByRole("article")).toBe(list);
  expect(list.scrollTop).toBe(120);
  expect(screen.getByDisplayValue("병원")).toBeTruthy();
  expect(screen.getByRole("button", { name: "긴급", pressed: true })).toBeTruthy();
  router.dispose();
});

it("빈 검색은 버튼 없이 안내하고 검색어를 지우면 선택한 분류가 유지된다", async () => {
  const router = visit(paths.guides);
  fireEvent.click(screen.getByRole("button", { name: "교통" }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "우주여행" } });
  expect(await screen.findByText("일치하는 가이드가 없어요")).toBeTruthy();
  expect(screen.queryByText("전체 가이드 보기")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect(screen.getByRole("button", { name: "교통", pressed: true })).toBeTruthy();
  expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
  router.dispose();
});

it("긴급 가이드 상세의 Esc는 연락처만 닫고 읽던 상세 화면을 유지한다", async () => {
  const router = visit(href.guide("ambulance"));
  const guide = screen.getByRole("dialog", { name: "구급차 부르기" });
  fireEvent.click(within(guide).getByRole("button", { name: "긴급 연락처" }));
  const panel = screen.getByRole("dialog", { name: "긴급 연락처" });
  fireEvent.keyDown(panel, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "긴급 연락처" })).toBeNull();
  expect(screen.getByRole("dialog", { name: "구급차 부르기" })).toBe(guide);
  expect(router.state.location.pathname).toBe(href.guide("ambulance"));
  router.dispose();
});

it("물품보관함은 네 장면을 모두 보여 주고 지금 보는 한 장만 움직인다", () => {
  const router = createMemoryRouter([{ path: paths.guide, element: <Guide /> }], { initialEntries: [href.guide("locker")] });
  render(<RouterProvider router={router} />);
  const list = document.querySelector<HTMLElement>('[data-restore-scroll="guide-steps"]')!;
  const scenes = [...list.querySelectorAll<HTMLElement>("[data-scene]")];
  const moving = () => scenes.filter(scene => scene.dataset.moving).map(scene => scene.dataset.scene);
  expect(scenes.map(scene => scene.dataset.scene)).toEqual(["1", "2", "3", "4"]);
  expect(moving()).toEqual(["1"]);
  const rect = (top: number, height: number) => ({ top, height }) as DOMRect;
  list.getBoundingClientRect = () => rect(100, 500);
  scenes.forEach((scene, i) => { scene.getBoundingClientRect = () => rect(100 + i * 280 - list.scrollTop, 200); });
  for (const [top, step] of [[0, "1"], [200, "2"], [480, "3"], [900, "4"]] as const) {
    list.scrollTop = top;
    fireEvent.scroll(list);
    expect(moving()).toEqual([step]);
  }
  router.dispose();
});

it("가이드 검색창은 입력 중에 옛 글자로 되돌아가지 않고, 분류와 함께 유지되며 새로 들어오면 비워진다", async () => {
  const router = createMemoryRouter([{ path: paths.guides, element: <GuideList /> }], { initialEntries: [paths.guides] });
  render(<RouterProvider router={router} />);
  const input = screen.getByRole<HTMLInputElement>("searchbox", { name: "가이드 검색" });
  const own = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
  const written: string[] = [];
  Object.defineProperty(input, "value", {
    configurable: true, get: () => own.get!.call(input), set: (value: string) => { written.push(value); own.set!.call(input, value); },
  });
  for (const value of ["ㅈ", "지", "지하", "지하철"]) {
    await act(async () => {
      own.set!.call(input, value);
      input.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    });
    expect(input.value).toBe(value);
  }
  expect(written).toEqual([]);
  expect(router.state.location.state).toMatchObject({ query: "지하철" });
  fireEvent.click(screen.getByRole("button", { name: "생활" }));
  await screen.findByRole("button", { name: "생활", pressed: true });
  expect(input.value).toBe("지하철");
  await act(() => router.navigate(paths.guides));
  expect(input.value).toBe("");
  router.dispose();
});

it("가이드 검색어 지우기 버튼은 글자가 있을 때만 보이고, 누르면 비운 뒤 검색창에 머문다", async () => {
  const router = visit(paths.guides);
  const input = screen.getByRole<HTMLInputElement>("searchbox");
  expect(screen.queryByRole("button", { name: "검색어 지우기" })).toBeNull();
  fireEvent.change(input, { target: { value: "환불" } });
  fireEvent.click(await screen.findByRole("button", { name: "검색어 지우기" }));
  expect(input.value).toBe("");
  expect(document.activeElement).toBe(input);
  await screen.findByRole("heading", { name: "추천 가이드" });
  router.dispose();
});

it("가이드 검색창을 누르면 추천 키워드가, 가이드를 본 뒤에는 최근 본 가이드가 세 개까지 뜬다", async () => {
  localStorage.clear();
  const router = visit(paths.guides);
  fireEvent.focus(screen.getByRole("searchbox"));
  const keywords = screen.getByRole("region", { name: "추천 키워드" });
  expect(within(keywords).getAllByRole("button")).toHaveLength(5);
  fireEvent.click(within(keywords).getByRole("button", { name: "약국" }));
  expect(await screen.findByRole("heading", { name: /검색 결과/ })).toBeTruthy();
  expect(screen.queryByRole("region", { name: "추천 키워드" })).toBeNull();

  for (const id of ["store", "bus", "pharmacy", "store", "restroom"]) await act(() => router.navigate(href.guide(id)));
  await act(() => router.navigate(paths.guides));
  fireEvent.focus(screen.getByRole("searchbox"));
  const recent = screen.getByRole("region", { name: "최근 본 가이드" });
  expect(within(recent).getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["restroom", "store", "pharmacy"].map(id => href.guide(id)));
  fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
  expect(screen.queryByRole("region", { name: "최근 본 가이드" })).toBeNull();
  fireEvent.click(screen.getByRole("searchbox"));
  fireEvent.click(screen.getByRole("button", { name: "검색 닫기" }));
  expect(screen.queryByRole("region", { name: "최근 본 가이드" })).toBeNull();
  localStorage.clear();
  router.dispose();
});
