// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { areas, byId, namsanGroups, places, title } from "../src/features/places";
import { mapPoint } from "../src/features/discover/data/map";
import { featured, overviewPins } from "../src/features/discover/data/seoul";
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

it.each(["손잡이", "아래로 끌기", "배경", "뒤로", "Escape"])("잠긴 장소 검색 → %s → 남산 → 원래 지도 순서로 복귀한다", async (method) => {
  const router = open(paths.discover, { filter: "산책" });
  fireEvent.change(screen.getByLabelText("장소 검색"), { target: { value: "모양이 다른 옛 돌" } });
  fireEvent.click(within(screen.getByLabelText("검색 결과")).getByRole("button", { name: /모양이 다른 옛 돌/ }));
  const handle = await screen.findByRole("button", { name: "장소 정보 닫기" });
  expect(router.state.location.pathname).toBe(href.place("dasan"));
  expect(screen.queryByText("다산성곽길")).toBeNull();
  expect(screen.getByText("게임으로 열기").getAttribute("href")).toBe(href.tutorial(byId("dasan")!.game!));
  if (method === "손잡이") fireEvent.click(handle);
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
  expect(within(screen.getByLabelText("지도 영역")).queryByLabelText(/다산성곽길|모양이 다른 옛 돌/)).toBeNull();
  router.dispose();
});

it("추천을 열고 요약, 사진 상세, 뒤로, 손잡이 순으로 누르면 보던 추천으로 돌아온다", async () => {
  const router = open();
  fireEvent.click(screen.getByLabelText("장소 검색"));
  fireEvent.click(screen.getByRole("button", { name: /서울 전체 보기/ }));
  await screen.findByLabelText(/서울 전체 · 열린 곳/);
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
  const close = await screen.findByRole("button", { name: "장소 정보 닫기" });
  expect(router.state.location.pathname).toBe(href.place("market"));
  expect(close.closest("a")).toBeNull();
  fireEvent.click(screen.getByText("유명한 곳"));
  expect(router.state.location.pathname).toBe(href.place("market"));
  fireEvent.click(screen.getByRole("link", { name: "망원시장 상세 보기" }));
  await screen.findByText("왜 좋은지");
  expect(router.state.location.pathname).toBe(href.placeDetail("market"));
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  fireEvent.click(await screen.findByRole("button", { name: "장소 정보 닫기" }));
  const restored = await within(await screen.findByLabelText("추천 장소")).findByText("망원시장");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state: { expanded: true, full: true } });
  expect(toggle().getAttribute("aria-expanded")).toBe("true");
  expect(restored.closest(".sm-content")?.scrollTop).toBe(90);
  router.dispose();
});

it("서울 개요의 동네 핀과 추천 장소가 모든 동네를 포함하며 필터 빈자리로 이동하지 않는다", () => {
  expect([...new Set(featured().map((p) => p.area))].sort()).toEqual([...areas].sort());
  const original = overviewPins(places);
  expect(original).toHaveLength(areas.length);
  for (const area of areas) {
    const anchor = original.find((pin) => "area" in pin && pin.area === area);
    const subset = places.filter((p) => p.area === area).slice(0, 1);
    const filtered = overviewPins(subset);
    expect(anchor).toBeDefined();
    expect(filtered).toHaveLength(1);
    expect(filtered[0]).toMatchObject({ area, members: subset, x: anchor!.x, y: anchor!.y });
  }
  expect(overviewPins([])).toEqual([]);
});

it.each(areas)("%s 먹거리 핀은 그 동네의 먹거리 목록만 표시한다", async (area) => {
  const router = open();
  fireEvent.click(screen.getByRole("button", { name: "먹거리" }));
  fireEvent.click(await screen.findByRole("button", { name: /^먹거리 \d+$/ }));
  const items = places.filter((p) => p.area === area && p.tags.includes("먹거리"));
  const name = title(area) + " 먹거리 " + items.length + "곳 보기";
  fireEvent.click(await screen.findByRole("link", { name }));
  await screen.findByText(title(area) + " 장소 목록");
  expect(router.state.location).toMatchObject({ pathname: href.districtPlaces(area), search: "", state: { filter: "먹거리" } });
  expect([...document.querySelectorAll(".tv-list .tv-row")].map((el) => el.getAttribute("href"))).toEqual(
    items.map((p) => href.place(p.id)),
  );
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  expect(await screen.findByRole("button", { name: "먹거리", pressed: true })).toBeTruthy();
  router.dispose();
});

it("남산 네 구역이 각각 자기 장소만 열고 필터로 범위를 넓히지 않는다", async () => {
  const router = open(href.districtMap("namsan"));
  for (const group of namsanGroups) {
    fireEvent.click(screen.getByRole("button", { name: new RegExp(group.name) }));
    const list = within(await screen.findByRole("dialog", { name: "주변 장소" }));
    expect(list.getAllByRole("listitem")).toHaveLength(group.ids.length);
    expect(router.state.location.pathname).toBe(href.districtMap("namsan"));
    fireEvent.click(list.getByRole("button", { name: "닫기" }));
    await act(() => router.navigate(href.districtPlaces("namsan"), { state: { group: group.id } }));
    await screen.findByText(group.name + " 장소 목록");
    const ids = () => [...document.querySelectorAll(".tv-list .tv-row")].map((el) => el.getAttribute("href")).sort();
    expect(ids()).toEqual(group.ids.map(href.place).sort());
    fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
    await screen.findByRole("link", { name: "먹거리", current: true });
    expect(ids()).toEqual(group.ids.filter((id) => byId(id)?.tags.includes("먹거리")).map(href.place).sort());
    await act(() => router.navigate(-1));
  }
  router.dispose();
});

it.each(areas)("%s 목록에서 지도와 목록을 왕복할 때 동네와 필터를 유지한다", async (area) => {
  const router = open(href.districtPlaces(area));
  fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
  await screen.findByRole("link", { name: "먹거리", current: true });
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  await screen.findByRole("button", { name: "먹거리", pressed: true });
  const state = { filter: "먹거리" };
  expect(router.state.location).toMatchObject({ pathname: href.districtMap(area), search: "", state });
  expect(screen.getByLabelText("서울 발견 지도").dataset.area).toBe(area);
  const items = places.filter((p) => p.area === area && p.tags.includes("먹거리") && !p.game);
  const card = within(screen.getByRole("article"));
  const place = items.find((p) => p.name === card.getByRole("heading").textContent);
  expect(place).toBeDefined();
  expect(card.getByText("정보 보기").getAttribute("href")).toBe(href.place(place!.id));
  if (area === "euljiro") {
    expect(place?.name).toBe("우래옥");
    fireEvent.click(card.getByText("정보 보기"));
    fireEvent.click(await screen.findByRole("link", { name: "지도에서 보기" }));
    await screen.findByRole("heading", { name: "우래옥" });
    expect(router.state.location).toMatchObject({ pathname: href.placeMap(place!.id), search: "", state });
    fireEvent.click(within(screen.getByLabelText("지도 영역")).getByRole("link", { name: "을지로 먹거리 장소 목록" }));
  } else {
    fireEvent.click(screen.getByRole("link", { name: /열린 곳/ }));
  }
  await screen.findByText(title(area) + " 장소 목록");
  expect(router.state.location).toMatchObject({ pathname: href.districtPlaces(area), search: "", state });
  expect(screen.getByRole("link", { name: "먹거리", current: true })).toBeTruthy();
  router.dispose();
});

it.each(["tower", "market", "mangwon-09", "coex", "seongsu-07", "euljiro-27"])(
  "%s 요약·상세에서 같은 지도 주소로 이동하고 선택한 장소와 외부 길찾기가 일치한다",
  async (id) => {
    const place = byId(id)!;
    const router = open(href.place(id));
    const map = href.placeMap(id);
    for (const url of [href.place(id), href.placeDetail(id)]) {
      if (url !== router.state.location.pathname) await act(() => router.navigate(url));
      const link = await screen.findByRole("link", { name: "지도에서 보기" });
      expect(link.getAttribute("href")).toBe(map);
      expect(screen.getByText("길찾기").getAttribute("href")).toBe(place.mapUrl);
      fireEvent.click(link);
      await screen.findByRole("heading", { name: place.name });
      expect(router.state.location).toMatchObject({ pathname: map, search: "" });
      expect(screen.getByLabelText("서울 발견 지도").dataset.area).toBe(place.area);
      expect(screen.getByRole("link", { name: "정보 보기" }).getAttribute("href")).toBe(href.place(id));
      expect(screen.getByText("길찾기").getAttribute("href")).toBe(place.mapUrl);
      expect(screen.getByRole("link", { name: "발견", current: "page" })).toBeTruthy();
      const grid = within(screen.getByLabelText("지도 영역"));
      if (mapPoint(id)) {
        const pin = grid.getByRole("button", { name: place.name, current: "location" });
        if (id === "tower") expect(pin.querySelector("img")).toBeTruthy();
      } else {
        const marker = grid.getByText("동네 위치").closest("a")!;
        const style = screen.getByLabelText("서울 발견 지도").style;
        const zoom = Number(style.getPropertyValue("--zoom"));
        const x = parseFloat(style.getPropertyValue("--offset-x")) * 4.3;
        const y = parseFloat(style.getPropertyValue("--offset-y")) * 9.32;
        expect((parseFloat(marker.style.left) - 215) * zoom + x + 215).toBeCloseTo(215);
        expect((parseFloat(marker.style.top) - 466) * zoom + y + 466).toBeCloseTo(396);
        expect(grid.queryByRole("button", { current: "location" })).toBeNull();
      }
      await act(() => router.navigate(-1));
      expect(router.state.location.pathname).toBe(url);
    }
    router.dispose();
  },
);

it.each([href.placeMap("unknown"), href.districtMap("unknown"), href.districtPlaces("unknown")])(
  "잘못된 주소 %s 에서 다른 동네로 넘어가지 않는다", (url) => {
    const router = open(url, { area: "namsan", placeId: "tower" });
    expect(screen.getByRole("link", { name: "서울 지도로" }).getAttribute("href")).toBe(paths.discover);
    expect(screen.queryByText("N서울타워")).toBeNull();
    router.dispose();
  },
);

it("잠긴 장소 지도에 직접 들어가도 이름과 개별 핀, 길찾기를 공개하지 않는다", () => {
  const router = open(href.placeMap("ilmi"), { area: "gangnam", placeId: "coex" });
  expect(screen.getByRole("heading", { name: byId("ilmi")!.hint })).toBeTruthy();
  expect(screen.queryByText("일미집")).toBeNull();
  expect(screen.queryByText("길찾기")).toBeNull();
  expect(screen.getByText("잠금 해제 방법 보기").getAttribute("href")).toBe(href.place("ilmi"));
  expect(document.querySelector('.pm-pin[href="/places/ilmi"]')).toBeNull();
  router.dispose();
});

it("좌표가 없는 장소는 다른 곳의 위치를 빌리지 않고 등록된 지도만 연결한다", () => {
  for (const id of ["coex", "forest", "mangwon-09", "euljiro-27", "unknown"]) expect(mapPoint(id)).toBeUndefined();
  const router = open(href.place("seongsu-07"));
  expect(screen.getByText("길찾기").getAttribute("href")).toBe(byId("seongsu-07")?.mapUrl);
  expect(screen.getByText("지도에서 보기").getAttribute("href")).toBe(href.placeMap("seongsu-07"));
  router.dispose();
});

it("저장 취소 후에도 선택한 장소를 유지하고 잠긴 장소에는 길찾기를 보여주지 않는다", async () => {
  const router = open(href.placeMap("river"), { filter: "저장한 곳" });
  expect(screen.getByRole("heading", { name: "망원한강공원" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "전체", pressed: true })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "숨은 명소" }));
  const card = within(screen.getByRole("article"));
  expect(await card.findByText("잠금 해제 방법 보기")).toBeTruthy();
  expect(card.queryByText("길찾기")).toBeNull();
  expect(within(screen.getByLabelText("지도 영역")).queryByRole("link")).toBeNull();
  const destination = card.getByText("잠금 해제 방법 보기").getAttribute("href");
  expect(destination).toMatch(/^\/places\//);
  fireEvent.click(card.getByText("잠금 해제 방법 보기"));
  await screen.findByRole("button", { name: "장소 정보 닫기" });
  expect(router.state.location.pathname).toBe(destination);
  router.dispose();
});

it("선택한 구역 지도에서 다른 장소를 열고 복귀해도 구역을 유지한다", async () => {
  const router = open(href.districtMap("namsan"), { group: "pildong" });
  await screen.findByRole("link", { name: "남산 지도 보기" });
  const grid = within(screen.getByLabelText("지도 영역"));
  expect(grid.getAllByRole("button").map(pin => pin.getAttribute("aria-label"))).toEqual(["남산골한옥마을", "태극당 본점"]);
  fireEvent.click(grid.getByRole("button", { name: "태극당 본점" }));
  const summary = within(await screen.findByLabelText("장소 요약"));
  fireEvent.click(summary.getByRole("button", { name: "태극당 본점" }));
  fireEvent.click(await screen.findByRole("link", { name: "태극당 본점 상세 보기" }));
  fireEvent.click(await screen.findByRole("link", { name: "지도에서 보기" }));
  await screen.findByRole("link", { name: "남산 지도 보기" });
  expect(router.state.location).toMatchObject({ pathname: href.districtMap("namsan"), state: { group: "pildong" } });
  router.dispose();
});

it("시트의 현금 팁은 해당 가이드를 열고 돌아가면 같은 장소가 남는다", async () => {
  const router = open(href.place("market"));
  fireEvent.click(screen.getByRole("link", { name: "시장에서 현금 내기" }));
  await screen.findByRole("heading", { name: "시장에서 현금 내기" });
  expect(router.state.location.pathname).toBe(href.guide("cash"));
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "장소 정보 닫기" });
  expect(router.state.location.pathname).toBe(href.place("market"));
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

it("동네 지도에서 장소 상세를 열었다가 돌아오면 기존 확대 배율과 중심을 복원한다", async () => {
  const path = href.placeMap("tower");
  const router = open(path);
  const grid = screen.getByLabelText("지도 영역");
  fireEvent.keyDown(grid, { key: "+" });
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  const view = () => {
    const style = screen.getByLabelText("서울 발견 지도").style;
    return ["--zoom", "--offset-x", "--offset-y"].map(key => style.getPropertyValue(key));
  };
  const previous = view();
  expect(previous).toEqual(["1.5", "-10%", "0%"]);
  fireEvent.click(screen.getByRole("link", { name: "정보 보기" }));
  fireEvent.click(await screen.findByRole("link", { name: "N서울타워 상세 보기" }));
  fireEvent.click(await screen.findByRole("link", { name: "지도에서 보기" }));
  await screen.findByRole("heading", { name: "N서울타워" });
  expect(router.state.location.pathname).toBe(path);
  expect(view()).toEqual(previous);
  router.dispose();
});

it("확정 여행 가이드의 삽화, 닫기, 필터 복원과 연습 게임 링크가 연결된다", async () => {
  const router = open(paths.guides);
  fireEvent.click(screen.getByRole("button", { name: "쇼핑·결제" }));
  fireEvent.click(screen.getByRole("link", { name: /계산하기.*4스텝/ }));
  const dialog = await screen.findByRole("dialog", { name: "시장에서 현금 내기" });
  expect(dialog.querySelectorAll('img[src*="/guide-cash-"]').length).toBe(5);
  const practice = within(dialog).getByRole("link", { name: /시장 카드 뒤집기/ });
  expect(practice.getAttribute("href")).toBe(paths.exploration);
  fireEvent.click(within(dialog).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "쇼핑·결제", pressed: true });
  expect(router.state.location.pathname).toBe(paths.guides);
  router.dispose();
});
