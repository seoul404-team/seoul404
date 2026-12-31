// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";

beforeEach(() => { vi.resetModules(); });
afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function open(url: string, saved?: string[]) {
  if (saved) localStorage.setItem("seoul404:local-v9:1", JSON.stringify({ saved }));
  const { placesRoutes } = await import("../routes");
  const { places } = await import("../data/catalog");
  const router = createMemoryRouter([...placesRoutes, { path: paths.discover, element: <div>지도</div> }], { initialEntries: [url] });
  render(<RouterProvider router={router} />);
  const shown = () => [...document.querySelectorAll<HTMLElement>("[data-place]")].map(tile => places.find(p => p.id === tile.dataset.place)!);
  return { router, places, shown };
}
const filterButton = () => within(screen.getByLabelText("장소 필터")).getByRole("button");
function pick(...names: string[]) {
  fireEvent.click(filterButton());
  const sheet = within(screen.getByRole("dialog", { name: "동네 선택" }));
  for (const name of names) fireEvent.click(sheet.getByRole("checkbox", { name: new RegExp("^" + name) }));
  fireEvent.click(sheet.getByRole("button", { name: /곳 보기$/ }));
}

it.each([paths.placeList, href.districtPlaces("seongsu")])("%s에는 동네와 저장한 곳, 카테고리를 보여 주고 지도에도 이어 준다", async url => {
  const { router, shown } = await open(url, ["tower"]);
  const filters = within(screen.getByLabelText("장소 필터"));
  expect(filters.getAllByRole("button")).toHaveLength(1);
  expect(filters.getAllByRole("link").map(link => link.textContent)).toEqual(["전체", "저장한 곳", "먹거리", "카페/바", "볼거리", "산책", "숨은 명소"]);
  fireEvent.click(filters.getByRole("link", { name: "먹거리" }));
  await screen.findByRole("link", { name: "먹거리", current: true });
  expect(shown().every(p => p.tags.includes("먹거리"))).toBe(true);
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  await screen.findByText("지도");
  expect(router.state.location.state).toMatchObject({ filter: "먹거리", mapArea: url === paths.placeList ? "seoul" : "seongsu" });
  router.dispose();
});

it("여러 동네와 카테고리를 함께 고르고, 지도에서는 카테고리를 뺀 서울 전체를 연다", async () => {
  const { router, places, shown } = await open(paths.placeList);
  fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
  await screen.findByRole("link", { name: "먹거리", current: true });
  pick("성수", "망원동");
  await vi.waitFor(() => expect(filterButton().textContent).toBe("망원동·성수"));
  expect(router.state.location).toMatchObject({ pathname: paths.placeList, search: "", state: { filter: "먹거리", areas: ["mangwon", "seongsu"] } });
  const expected = places.filter(p => ["mangwon", "seongsu"].includes(p.area) && p.tags.includes("먹거리"));
  const all = new Set(shown().map(p => p.id));
  for (let page = 2; screen.queryByRole("link", { name: page + "페이지" }); page++) {
    const before = shown()[0].id;
    fireEvent.click(screen.getByRole("link", { name: page + "페이지" }));
    await vi.waitFor(() => expect(shown()[0].id).not.toBe(before));
    shown().forEach(p => all.add(p.id));
  }
  expect([...all].sort()).toEqual(expected.map(p => p.id).sort());
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  await screen.findByText("지도");
  expect(router.state.location.state).toEqual({ filter: "전체", mapArea: "seoul" });
  router.dispose();
});

it("한 동네 목록에서 다른 동네로 바로 바꾸면 카테고리를 유지하고 1페이지부터 보여 준다", async () => {
  const { router, shown } = await open(href.districtPlaces("seongsu"));
  expect(filterButton().textContent).toBe("성수");
  fireEvent.click(screen.getByRole("link", { name: "2페이지" }));
  await screen.findByRole("link", { name: "2페이지", current: "page" });
  pick("성수", "강남");
  await screen.findByText("강남 장소 목록");
  expect(router.state.location.pathname).toBe(href.districtPlaces("gangnam"));
  expect(screen.getByRole("link", { name: "1페이지" }).getAttribute("aria-current")).toBe("page");
  expect(shown().every(p => p.area === "gangnam")).toBe(true);
  pick("서울 전체");
  await screen.findByText("장소 목록");
  expect(router.state.location.pathname).toBe(paths.placeList);
  router.dispose();
});

it("앞뒤 페이지 번호를 항상 보여 준다", async () => {
  const { pageSteps } = await import("../ui/Pagination");
  expect(pageSteps(1, 2)).toEqual([1, 2]);
  expect(pageSteps(1, 15)).toEqual([1, 2, 3, "…", 15]);
  expect(pageSteps(4, 15)).toEqual([1, 2, 3, 4, 5, "…", 15]);
  expect(pageSteps(7, 15)).toEqual([1, "…", 6, 7, 8, "…", 15]);
  expect(pageSteps(15, 15)).toEqual([1, "…", 13, 14, 15]);
  for (let total = 2; total <= 15; total++) for (let page = 1; page <= total; page++) {
    const steps = pageSteps(page, total);
    expect(steps.length).toBeLessThanOrEqual(7);
    expect(new Set(steps.filter(step => step !== "…")).size).toBe(steps.filter(step => step !== "…").length);
    expect(steps).toEqual(expect.arrayContaining([1, page, total, Math.max(1, page - 1), Math.min(total, page + 1)]));
  }
});

it("화살표로 한 페이지씩 옮기고 처음과 끝에서는 누를 수 없다", async () => {
  const { shown } = await open(paths.placeList);
  const link = (name: string) => screen.queryByRole("link", { name });
  const first = shown()[0].id;
  expect(link("이전 페이지")).toBeNull();
  fireEvent.click(link("다음 페이지")!);
  await screen.findByRole("link", { name: "2페이지", current: "page" });
  expect(shown()[0].id).not.toBe(first);
  fireEvent.click(link("이전 페이지")!);
  await screen.findByRole("link", { name: "1페이지", current: "page" });
  expect(shown()[0].id).toBe(first);
  fireEvent.click(link("15페이지")!);
  await screen.findByRole("link", { name: "15페이지", current: "page" });
  expect(link("다음 페이지")).toBeNull();
  expect(link("이전 페이지")).toBeTruthy();
});

it("전체 목록은 10곳씩 15페이지로 나누고 장소를 보고 돌아와도 페이지를 유지한다", async () => {
  const { router, shown } = await open(paths.placeList);
  expect(shown()).toHaveLength(10);
  fireEvent.click(screen.getByRole("link", { name: "15페이지" }));
  await vi.waitFor(() => expect(shown()).toHaveLength(7));
  await router.navigate(paths.discover);
  await router.navigate(-1);
  await vi.waitFor(() => expect(shown()).toHaveLength(7));
  fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
  await screen.findByRole("link", { name: "1페이지", current: "page" });
  router.dispose();
});

it("저장한 장소도 동네와 카테고리로 나누어 본다", async () => {
  const { router, shown } = await open(paths.saved, ["tower", "tonkatsu", "market", "forest"]);
  const ids = () => shown().map(p => p.id).sort();
  expect(ids()).toEqual(["forest", "market", "tonkatsu", "tower"]);
  pick("남산", "성수");
  await vi.waitFor(() => expect(ids()).toEqual(["forest", "tonkatsu", "tower"]));
  expect(router.state.location.pathname).toBe(paths.saved);
  fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
  await vi.waitFor(() => expect(ids()).toEqual(["tonkatsu"]));
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  await screen.findByText("지도");
  expect(router.state.location.state).toEqual({ filter: "저장한 곳", mapArea: "seoul", savedAreas: ["namsan", "seongsu"] });
  router.dispose();
});

it("장소 목록에서 저장한 곳만 골라 보고 고른 동네와 함께 지도로 이어 준다", async () => {
  const { router, shown } = await open(paths.placeList, ["tower", "market", "forest"]);
  fireEvent.click(screen.getByRole("link", { name: "저장한 곳" }));
  await vi.waitFor(() => expect(shown().map(p => p.id).sort()).toEqual(["forest", "market", "tower"]));
  pick("남산", "성수");
  await vi.waitFor(() => expect(shown().map(p => p.id).sort()).toEqual(["forest", "tower"]));
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  await screen.findByText("지도");
  expect(router.state.location.state).toEqual({ filter: "저장한 곳", mapArea: "seoul", savedAreas: ["namsan", "seongsu"] });
  router.dispose();
});

it("저장한 곳이 없으면 안내를 보여 주고 다른 필터로 돌아갈 수 있다", async () => {
  const { router, shown } = await open(paths.placeList);
  fireEvent.click(screen.getByRole("link", { name: "저장한 곳" }));
  expect(await screen.findByText("아직 저장한 곳이 없어요")).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: "전체" }));
  await vi.waitFor(() => expect(shown().length).toBeGreaterThan(0));
  router.dispose();
});
