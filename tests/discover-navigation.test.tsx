// @vitest-environment jsdom
import "./explorationSession";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { areas, byId, places, title } from "../src/features/places";
import { featured } from "../src/features/discover/data/seoul";
import { href, paths } from "../src/shared/navigation/paths";

vi.mock(import("../src/features/discover/model/mapDesign"), async original => ({
  ...await original(),
  drawMapTile: vi.fn(() => new Promise<void>(() => {})),
}));

HTMLElement.prototype.scrollTo = function (this: HTMLElement, left: number, top: number) {
  this.scrollLeft = left;
  this.scrollTop = top;
} as typeof HTMLElement.prototype.scrollTo;

beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: true })));
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

let mapEntry = 0;
function open(pathname: string = paths.discover, state?: object) {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname, state, key: String(++mapEntry) }] });
  render(<RouterProvider router={router} />);
  return router;
}

it.each(["닫기 버튼", "아래로 끌기", "배경", "뒤로", "Escape"])("잠긴 장소 검색 → %s → 남산 → 원래 지도 순서로 복귀한다", async (method) => {
  const router = open(paths.discover, { filter: "산책" });
  fireEvent.change(screen.getByLabelText("장소 검색"), { target: { value: "옛 성곽을 따라 걷는" } });
  fireEvent.submit(screen.getByLabelText<HTMLInputElement>("장소 검색").form!);
  fireEvent.click(within(screen.getByLabelText("검색 결과")).getByRole("button", { name: /옛 성곽을 따라 걷는/ }));
  const handle = await screen.findByRole("button", { name: /^숨은 명소 ·/ });
  expect(router.state.location.pathname).toBe(href.place("dasan"));
  expect(screen.queryByText("다산성곽길")).toBeNull();
  expect(screen.getByText("게임으로 열기").getAttribute("href")).toBe(href.tutorial(byId("dasan")!.game!));
  if (method === "닫기 버튼") fireEvent.click(screen.getByRole("button", { name: "장소 정보 닫기" }));
  if (method === "배경") fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  if (method === "뒤로") await act(() => router.navigate(-1));
  if (method === "Escape") fireEvent.keyDown(handle, { key: "Escape" });
  if (method === "아래로 끌기") {
    const down = { pointerId: 1, isPrimary: true, button: 0, clientX: 215, clientY: 500 };
    fireEvent.pointerDown(handle, down);
    fireEvent.pointerMove(handle, { ...down, clientY: 562 });
    fireEvent.pointerUp(handle, { ...down, clientY: 562 });
  }
  await screen.findByRole("heading", { name: "남산" });
  expect(router.state.location.pathname).toBe(href.district("namsan"));
  expect(screen.queryByLabelText("장소 정보 닫기")).toBeNull();
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByLabelText("지도 영역");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { filter: "산책" } });
  expect(within(screen.getByLabelText("지도 영역")).queryByLabelText(/다산성곽길|옛 성곽을 따라 걷는/)).toBeNull();
  router.dispose();
});

it.each([false, true])("Esc는 추천 시트만 접고 먹거리 필터를 유지한다 (펼침: %s)", async expanded => {
  const router = open(paths.discover, { filter: "먹거리", expanded, full: expanded });
  const chip = await screen.findByRole("button", { name: "맛집", pressed: true });
  const map = screen.getByLabelText("서울 발견 지도");
  const entry = router.state.location.key;
  fireEvent.keyDown(chip, { key: "Escape" });
  expect(map.dataset.expanded).toBe("false");
  expect(chip.getAttribute("aria-pressed")).toBe("true");
  expect(router.state.location.state.filter).toBe("먹거리");
  if (!expanded) expect(router.state.location.key).toBe(entry);
  router.dispose();
});

it("추천을 열고 요약, 사진 상세, 뒤로, 손잡이 순으로 누르면 보던 추천으로 돌아온다", async () => {
  const router = open();
  fireEvent.change(screen.getByLabelText("장소 검색"), { target: { value: "서울" } });
  fireEvent.submit(screen.getByLabelText<HTMLInputElement>("장소 검색").form!);
  fireEvent.click(screen.getByRole("button", { name: "지도로 서울 전체 보기" }));
  await screen.findByLabelText(/서울 전체 보기 · 열린 곳/);
  expect(screen.getByRole("button", { name: "이런 곳 어때요?" }).textContent).toBe("서울이런 곳 어때요?");
  const toggle = () => screen.getByRole("button", { name: "이런 곳 어때요?" });
  fireEvent.click(toggle());
  await screen.findByRole("button", { name: "이런 곳 어때요?", expanded: true });
  fireEvent.click(toggle());
  await waitFor(() => expect(router.state.location.state.full).toBe(true));
  const original = await within(screen.getByLabelText("추천 장소")).findByText("망원시장");
  const body = original.closest(".sm-content")!;
  body.scrollTop = 90;
  fireEvent.scroll(body);
  fireEvent.click(original);
  const card = within(await screen.findByLabelText("장소 요약"));
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { focus: "market" } });
  fireEvent.click(card.getByRole("button", { name: "망원시장" }));
  await screen.findByText("포포의 팁");
  expect(router.state.location.pathname).toBe(href.placeDetail("market"));
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByLabelText("장소 요약");
  fireEvent.click(screen.getByRole("button", { name: "장소 정보 닫기" }));
  const restored = await within(await screen.findByLabelText("추천 장소")).findByText("망원시장");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state: { expanded: true, full: true } });
  expect(toggle().getAttribute("aria-expanded")).toBe("true");
  expect(restored.closest(".sm-content")?.scrollTop).toBe(90);
  router.dispose();
});

it("추천 장소는 모든 동네를 포함한다", () => {
  expect([...new Set(featured().map((p) => p.area))].sort()).toEqual([...areas].sort());
});

it.each(areas)("%s 먹거리 핀은 그 동네의 먹거리 목록만 표시한다", async (area) => {
  const router = open();
  fireEvent.click(screen.getByRole("button", { name: "맛집" }));
  fireEvent.click(await screen.findByRole("button", { name: /^맛집 \d+$/ }));
  const items = places.filter((p) => p.area === area && p.tags.includes("먹거리"));
  const name = title(area) + " 맛집 " + items.length + "곳 보기";
  fireEvent.click(await screen.findByRole("link", { name }));
  await screen.findByText(title(area) + " 장소 목록");
  expect(router.state.location).toMatchObject({ pathname: href.districtPlaces(area), search: "", state: { filter: "먹거리" } });
  // 열린 곳이 먼저, 잠긴 곳은 뒤에 온다.
  expect([...document.querySelectorAll(".tv-list [data-place]")].map((el) => el.getAttribute("href"))).toEqual(
    [...items.filter(p => !p.game), ...items.filter(p => p.game)].map((p) => href.place(p.id)),
  );
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  expect(await screen.findByRole("button", { name: "맛집", pressed: true })).toBeTruthy();
  router.dispose();
});

it("상세의 현금 팁은 해당 가이드를 열고 돌아가면 같은 장소가 남는다", async () => {
  const router = open(href.placeDetail("market"));
  fireEvent.click(screen.getByRole("link", { name: "시장에서 현금 내기" }));
  await screen.findByRole("heading", { name: "시장에서 현금 내기" });
  expect(router.state.location.pathname).toBe(href.guide("cash"));
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByText("포포의 팁");
  expect(router.state.location.pathname).toBe(href.placeDetail("market"));
  router.dispose();
});

it("서울 지도를 이동한 뒤 추천을 열고 닫아도 같은 배율과 위치를 유지한다", async () => {
  const router = open();
  const grid = screen.getByLabelText("지도 영역");
  const zoom = () => Number(grid.querySelector<HTMLCanvasElement>("canvas.osm-tile")!.dataset.tile!.split("/")[0]);
  const initialZoom = zoom();
  fireEvent.keyDown(grid, { key: "+" });
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  const tiles = () => Array.from(grid.querySelectorAll<HTMLCanvasElement>("canvas.osm-tile"),
    tile => [tile.dataset.tile, tile.style.left, tile.style.top, tile.parentElement?.style.transform]);
  const moved = tiles();
  expect(zoom()).toBe(initialZoom + 1);
  const handle = screen.getByRole("button", { name: "이런 곳 어때요?" });
  for (const state of [{ expanded: true, full: false }, { expanded: true, full: true }, { expanded: false, full: false }]) {
    fireEvent.click(handle);
    await waitFor(() => expect(router.state.location.state).toMatchObject(state));
    expect(tiles()).toEqual(moved);
  }
  router.dispose();
});

it("확정 여행 가이드의 삽화, 닫기, 필터 복원이 연결된다", async () => {
  const router = open(paths.guides);
  fireEvent.click(screen.getByRole("button", { name: "쇼핑·결제" }));
  fireEvent.click(screen.getByRole("link", { name: /계산하기/ }));
  const dialog = await screen.findByRole("dialog", { name: "시장에서 현금 내기" });
  expect(dialog.querySelectorAll('img[src*="/guide-cash-"]').length).toBe(4);
  fireEvent.click(within(dialog).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "쇼핑·결제", pressed: true });
  expect(router.state.location.pathname).toBe(paths.guides);
  router.dispose();
});
