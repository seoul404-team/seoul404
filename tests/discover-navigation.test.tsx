// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { areas, byId, namsanGroups, places, title } from "../src/features/places";
import { mapPoint } from "../src/features/discover/data/map";
import { featured, overviewPins } from "../src/features/discover/data/seoul";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = function (this: HTMLElement, left: number, top: number) {
  this.scrollLeft = left;
  this.scrollTop = top;
} as typeof HTMLElement.prototype.scrollTo;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function open(pathname: string = paths.discover, state?: object) {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname, state }] });
  render(<RouterProvider router={router} />);
  return router;
}

it("추천을 열고 요약, 사진 상세, 뒤로, 손잡이 순으로 누르면 보던 추천으로 돌아온다", async () => {
  const router = open();
  const toggle = () => screen.getByRole("button", { name: "이런 곳 어때요?" });
  fireEvent.click(toggle());
  const original = await screen.findByText("망원시장");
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
  const restored = await screen.findByText("망원시장");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state: { expanded: true } });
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
  const items = places.filter((p) => p.area === area && p.tags.includes("먹거리"));
  const name = title(area) + " 먹거리 " + items.length + "곳 보기";
  fireEvent.click(await screen.findByRole("link", { name }));
  await screen.findByText(title(area) + " 장소 목록");
  expect(router.state.location).toMatchObject({ pathname: paths.placeList, search: "", state: { area, filter: "먹거리" } });
  expect([...document.querySelectorAll(".tv-list .tv-row")].map((el) => el.getAttribute("href"))).toEqual(
    items.map((p) => href.place(p.id)),
  );
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  expect(await screen.findByRole("button", { name: "먹거리", pressed: true })).toBeTruthy();
  router.dispose();
});

it("남산 네 구역이 각각 자기 장소만 열고 필터로 범위를 넓히지 않는다", async () => {
  const router = open(paths.discover, { area: "namsan" });
  for (const group of namsanGroups) {
    fireEvent.click(screen.getByRole("link", { name: new RegExp(group.name) }));
    await screen.findByText(group.name + " 장소 목록");
    const ids = () => [...document.querySelectorAll(".tv-list .tv-row")].map((el) => el.getAttribute("href")).sort();
    expect(ids()).toEqual(group.ids.map(href.place).sort());
    fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
    await screen.findByRole("link", { name: "먹거리", current: true });
    expect(ids()).toEqual(group.ids.filter((id) => byId(id)?.category === "먹거리").map(href.place).sort());
    await act(() => router.navigate(-1));
  }
  router.dispose();
});

it.each(areas)("%s 목록에서 지도와 목록을 왕복할 때 동네와 필터를 유지한다", async (area) => {
  const router = open(paths.placeList, { area });
  fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
  await screen.findByRole("link", { name: "먹거리", current: true });
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  await screen.findByRole("button", { name: "먹거리", pressed: true });
  const state = { area, filter: "먹거리" };
  expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state });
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
    expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state });
    fireEvent.click(within(screen.getByLabelText("지도 영역")).getByRole("link", { name: "을지로 먹거리 장소 목록" }));
  } else {
    fireEvent.click(screen.getByRole("link", { name: /열린 곳/ }));
  }
  await screen.findByText(title(area) + " 장소 목록");
  expect(router.state.location).toMatchObject({ pathname: paths.placeList, search: "", state });
  expect(screen.getByRole("link", { name: "먹거리", current: true })).toBeTruthy();
  router.dispose();
});

it("좌표가 없는 장소는 다른 곳의 위치를 빌리지 않고 등록된 지도만 연결한다", () => {
  for (const id of ["coex", "forest", "mangwon-09", "euljiro-27", "unknown"]) expect(mapPoint(id)).toBeUndefined();
  const router = open(href.place("seongsu-07"));
  expect(screen.getByText("네이버 지도에서 보기").getAttribute("href")).toBe(byId("seongsu-07")?.mapUrl);
  expect(screen.getByText("성수 둘러보기").getAttribute("href")).toBe(href.district("seongsu"));
  router.dispose();
});

it("저장 취소 후에도 선택한 장소를 유지하고 잠긴 장소에는 길찾기를 보여주지 않는다", async () => {
  const router = open(paths.discover, { area: "mangwon", placeId: "river", filter: "저장한 곳" });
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

it("구역 목록과 지도를 왕복해도 다른 구역이나 남산 타워로 바뀌지 않는다", async () => {
  const router = open(paths.discover, { area: "namsan" });
  fireEvent.click(screen.getByRole("link", { name: /필동·장충/ }));
  fireEvent.click(await screen.findByText("지도에서 보기"));
  await screen.findByRole("link", { name: "남산 지도 보기" });
  const pins = within(screen.getByLabelText("지도 영역")).getAllByRole("link");
  expect(pins.map((pin) => pin.getAttribute("href"))).toEqual([href.place("hanok"), href.place("bakery")]);
  fireEvent.click(screen.getByRole("link", { name: "태극당 본점" }));
  fireEvent.click(await screen.findByText("지도에서 보기"));
  await screen.findByRole("heading", { name: "태극당 본점" });
  expect(router.state.location.state).toMatchObject({ area: "namsan", group: "pildong", placeId: "bakery" });
  fireEvent.click(screen.getByText("정보 보기"));
  fireEvent.click(await screen.findByText("지도에서 보기"));
  await screen.findByRole("heading", { name: "태극당 본점" });
  expect(router.state.historyAction).toBe("POP");
  router.dispose();
});

it("시트의 현금 팁은 해당 가이드를 열고 돌아가면 같은 장소가 남는다", async () => {
  const router = open(href.place("market"));
  fireEvent.click(screen.getByRole("link", { name: "시장에서 현금 내는 법" }));
  await screen.findByRole("heading", { name: "시장에서 현금 내는 법" });
  expect(router.state.location.pathname).toBe(href.guide("cash"));
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "장소 정보 닫기" });
  expect(router.state.location.pathname).toBe(href.place("market"));
  router.dispose();
});

it("서울 지도를 이동한 뒤 추천을 열고 닫아도 같은 배율과 위치를 유지한다", async () => {
  const router = open();
  const grid = screen.getByLabelText("지도 영역");
  const map = screen.getByLabelText("서울 발견 지도");
  fireEvent.keyDown(grid, { key: "+" });
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  const handle = screen.getByRole("button", { name: "이런 곳 어때요?" });
  for (const expanded of [true, false]) {
    fireEvent.click(handle);
    await screen.findByRole("button", { name: "이런 곳 어때요?", expanded });
    expect(map.style.getPropertyValue("--zoom")).toBe("1.5");
    expect(map.style.getPropertyValue("--offset-x")).toBe("-10%");
  }
  router.dispose();
});

it("확정 여행 가이드의 삽화, 닫기, 필터 복원과 FOW 연습 링크가 연결된다", async () => {
  const router = open(paths.guides);
  fireEvent.click(screen.getByRole("button", { name: "결제" }));
  fireEvent.click(screen.getByRole("link", { name: "계산하기 4스텝" }));
  const dialog = await screen.findByRole("dialog", { name: "시장에서 현금 내는 법" });
  expect(dialog.querySelectorAll('img[src*="/guide-cash-"]').length).toBe(5);
  const practice = within(dialog).getByRole("link", { name: /시장 카드 뒤집기/ });
  expect(practice.getAttribute("href")).toBe(paths.exploration);
  fireEvent.click(within(dialog).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "결제", pressed: true });
  expect(router.state.location.pathname).toBe(paths.guides);
  router.dispose();
});
