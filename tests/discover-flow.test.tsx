// @vitest-environment jsdom
import "./explorationSession";
import { act, cleanup, fireEvent, render, waitFor, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";
import { mockLocation } from "./mockLocation";
import { areas, placeArtSrc, places, title } from "../src/features/places";
import { drawMapTile } from "../src/features/discover/model/mapDesign";
import { mapCamera } from "../src/features/discover/model/mapCamera";
import { courseStops } from "../src/features/discover/data/courses";
import { courseMapStops, courseMapView } from "../src/features/discover/model/courseMap";
import { discoveryLayout } from "../src/features/discover/model/discoveryLayout";
import { districtView, publicPoints } from "../src/features/discover/data/discoveryPoints";
import { hiddenPreviewPoints } from "../src/features/discover/data/hiddenPoints";
import { fetchMapPoints } from "../src/features/discover/data/mapPoints";
import { project, screenPoint, viewport, visibleTiles } from "../src/features/discover/model/streetMap";

vi.mock(import("../src/features/discover/model/mapDesign"), async original => ({
  ...await original(),
  drawMapTile: vi.fn(() => new Promise<void>(() => {})),
}));

// 실제 서버의 비공개 데이터 없이 승인된 응답과 잠금 조건을 함께 검증한다.
vi.mock("../src/features/discover/data/mapPoints", () => ({
  fetchMapPoints: vi.fn(async () => new Map([
    ["jamdubong", { lat: 37.551, lng: 126.992 }],
    ["ilmi", { lat: 37.548, lng: 126.993 }],
    ["dasan", { lat: 37.555, lng: 126.994 }],
  ])),
}));

HTMLElement.prototype.scrollTo = () => {};
function search(text: string) {
  const input = screen.getByLabelText<HTMLInputElement>("장소 검색");
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.form!);
  return within(screen.getByLabelText("검색 결과"));
}
function tiles(grid: HTMLElement) {
  return Array.from(grid.querySelectorAll<HTMLCanvasElement>("canvas.osm-tile"), tile => tile.dataset.tile!);
}

// 목록은 10곳씩 나뉘므로 찾는 장소가 나올 때까지 페이지를 넘긴다.
async function findListed(text: string | RegExp) {
  await screen.findByRole("navigation", { name: "페이지" });
  while (!screen.queryByText(text)) {
    const page = screen.getByRole("link", { current: "page", name: /페이지$/ }).textContent;
    fireEvent.click(screen.getByRole("link", { name: Number(page) + 1 + "페이지" }));
    await waitFor(() => expect(screen.getByRole("link", { current: "page", name: /페이지$/ }).textContent).not.toBe(page));
  }
  return screen.getByText(text);
}

it("검색창을 누르면 추천 키워드, 입력 중에는 추천 검색어, 엔터를 치면 결과를 보여 준다", async () => {
  const router = await visit(paths.saved);
  expect(await screen.findByText("아직 저장한 곳이 없어요")).toBeTruthy();
  expect(screen.queryByRole("link", { name: "서울 장소 둘러보기" })).toBeNull();
  await act(() => router.navigate(paths.discover));
  const input = await screen.findByLabelText("장소 검색");
  fireEvent.focus(input);
  const browse = () => within(screen.getByLabelText("추천 키워드"));
  const keywords = ["시장", "베이커리", "디저트", "공원", "서점"];
  expect(browse().getAllByRole("button").map(button => button.textContent)).toEqual(keywords.map((word, i) => i + 1 + word));
  // 키워드를 누르면 종류나 이름이 맞는 장소가 바로 나온다.
  for (const word of keywords) {
    fireEvent.click(browse().getByRole("button", {name: word}));
    expect(input).toHaveProperty("value", word);
    const names = within(screen.getByLabelText("검색 결과")).getAllByRole("button").map(button => button.textContent);
    expect(names.length).toBeGreaterThan(2);
    expect(names.some(name => name?.endsWith("잠김"))).toBe(false);
    const [place] = places.filter(p => !p.game && p.location?.includes(word));
    expect(names.some(name => name?.startsWith(place.name))).toBe(true);
    fireEvent.change(input, {target: {value: ""}});
  }
  fireEvent.change(input, {target: {value: "   "}});
  expect(browse()).toBeTruthy();

  fireEvent.change(input, {target: {value: "망원시"}});
  expect(screen.queryByLabelText("추천 키워드")).toBeNull();
  expect(screen.queryByLabelText("검색 결과")).toBeNull();
  fireEvent.click(within(screen.getByLabelText("추천 검색어")).getByRole("button", {name: "망원시장"}));
  expect(within(screen.getByLabelText("검색 결과")).getByRole("button", {name: /^망원시장/})).toBeTruthy();
  expect(screen.queryByLabelText("추천 검색어")).toBeNull();

  // 엔터를 치기 전에는 결과가 없다고 알리지 않고, 잠긴 명소의 이름도 추천하지 않는다.
  for (const value of ["우주여행", "다산성곽길"]) {
    fireEvent.change(input, {target: {value}});
    expect(screen.queryByText("일치하는 장소가 없어요")).toBeNull();
    expect(screen.queryByLabelText("추천 검색어")).toBeNull();
  }
  const empty = search("우주여행");
  expect(empty.getByText("일치하는 장소가 없어요")).toBeTruthy();
  expect(empty.queryByRole("button")).toBeNull();
  fireEvent.change(input, {target: {value: ""}});
  expect(screen.queryByLabelText("검색 결과")).toBeNull();
  expect(browse()).toBeTruthy();
  router.dispose();
});

const key = "seoul404:local-v9:1";
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduced-motion") }));
  vi.mocked(drawMapTile).mockClear();
  vi.resetModules();
  mockLocation();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function visit(url: string, state?: object) {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname: url, state }] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

it.each([
  ["gangnam", "coex"],
  ["mangwon", "market"],
  ["seongsu", "forest"],
  ["euljiro", "euljiro-01"],
  ["namsan", "tower"],
])("%s에서 지도를 이동한 뒤 새로고침해도 마지막 권역을 연다", async (area, id) => {
  const router = await visit(paths.discover);
  if (area !== "namsan") {
    search(title(area));
    fireEvent.click(screen.getByRole("button", { name: title(area) + " 동네 보기" }));
  }
  fireEvent.keyDown(screen.getByLabelText("지도 영역"), { key: "ArrowRight" });
  await waitFor(() => expect(router.state.location.state?.area).toBe(area));
  const state = router.state.location.state;
  router.dispose();
  cleanup();

  // 새 문서에서는 브라우저의 이력만 남고 지도 메모리는 초기화된다.
  vi.resetModules();
  const reopened = await visit(paths.discover, state);
  expect(screen.getByRole("link", { name: title(area) + " 코스 보기" })).toBeTruthy();
  const map = within(screen.getByLabelText("지도 영역"));
  const pin = map.getByLabelText(places.find(p => p.id === id)!.name);
  const expected = screenPoint(districtView(area, publicPoints), publicPoints.get(id)!);
  expect(parseFloat(pin.style.left)).toBeCloseTo(expected.left);
  expect(parseFloat(pin.style.top)).toBeCloseTo(expected.top);
  reopened.dispose();
});

it("위치 추적은 동의 후에만 시작하며 잠긴 장소의 이름을 숨긴다", async () => {
  const router = await visit(paths.discover);
  const head = screen.getByRole("button", { name: "내 위치" });
  expect(head.querySelector("svg")).toBeTruthy();
  fireEvent.click(head);
  fireEvent.click(await screen.findByText("앱을 사용하는 동안 허용"));
  expect(await screen.findByLabelText("포포 · 내 위치")).toBeTruthy();
  expect(router.state.location.pathname).toBe(paths.discover);
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(within(screen.getByLabelText("지도 영역")).queryByLabelText("다산성곽길")).toBeNull();
  fireEvent.click(search("상가 옥상에서 바라보는 종묘").getByRole("button", { name: /상가 옥상에서 바라보는 종묘/ }));
  await screen.findByText("잠금 해제 방법 보기");
  expect(screen.queryByText("세운옥상")).toBeNull();
  expect(router.state.location).toMatchObject({ pathname: "/places/euljiro-28", search: "" });
  router.dispose();
});

it("한 번만 허용하면 기기 위치로 한 번 이동하고 추적하거나 좌표를 저장하지 않는다", async () => {
  const router = await visit(paths.discover);
  const fix = { lat: 37.4979, lng: 127.0276 };
  vi.mocked(navigator.geolocation.getCurrentPosition).mockImplementationOnce(success =>
    success({ coords: { latitude: fix.lat, longitude: fix.lng, accuracy: 10 } } as GeolocationPosition));
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("한 번 허용"));
  await screen.findByLabelText("포포 · 내 위치");
  expect(tiles(screen.getByLabelText("지도 영역"))).toEqual(visibleTiles(project(fix, 16)).map(t => t.id));
  expect(screen.getByText("강남 코스 보기")).toBeTruthy();
  expect(navigator.geolocation.watchPosition).not.toHaveBeenCalled();
  expect(JSON.stringify([localStorage, router.state.location])).not.toMatch(/37\.4979|127\.0276/);
  // 다시 누르면 포포만 돌아가고, 또 누르면 묻지 않고 한 번만 찾는다.
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(tiles(screen.getByLabelText("지도 영역"))).toEqual(visibleTiles(project(fix, 16)).map(t => t.id));
  expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(screen.queryByText("한 번 허용")).toBeNull();
  await screen.findByLabelText("포포 · 내 위치");
  expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledTimes(2);
  expect(navigator.geolocation.watchPosition).not.toHaveBeenCalled();
  router.dispose();
});

it("검색창과 결과 목록 안에서는 검색을 유지하고 바깥을 누르면 지도에서 닫는다", async () => {
  const router = await visit(paths.discover);
  const input = screen.getByLabelText<HTMLInputElement>("장소 검색");
  const result = search("망원시장").getByRole("button", { name: /^망원시장/ });
  fireEvent.pointerDown(input);
  fireEvent.pointerDown(result);
  expect(screen.getByLabelText("검색 결과").contains(result)).toBe(true);
  fireEvent.pointerDown(screen.getByLabelText("서울 발견 지도"));
  expect(screen.queryByLabelText("검색 결과")).toBeNull();
  expect(input.value).toBe("");
  expect(screen.getByLabelText("지도 영역").hasAttribute("inert")).toBe(false);
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("검색의 동네는 같은 발견 지도에서 실제 위경도로 이동하고 장소는 상세를 바로 연다", async () => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled();
  const landmarks = ["tower", "market", "coex", "forest", "euljiro-01"];
  for (const [i, area] of areas.entries()) {
    search(title(area));
    const results = within(screen.getByLabelText("검색 결과"));
    expect(results.queryByRole("link")).toBeNull();
    fireEvent.click(results.getByRole("button", { name: title(area) + " 동네 보기" }));
    await waitFor(() => expect(router.state.location.state?.area).toBe(area));
    expect(router.state.location.pathname).toBe(paths.discover);
    expect(screen.getByLabelText("지도 영역")).toBe(grid);
    expect(screen.getByRole("link", { name: title(area) + " 코스 보기" }).getAttribute("href")).toBe(href.district(area));
    expect(screen.queryByLabelText("검색 결과")).toBeNull();
    const view = districtView(area, publicPoints);
    expect(tiles(grid)).toEqual(visibleTiles(view).map(tile => tile.id));
    const id = landmarks[i];
    const pin = within(grid).getByLabelText(places.find(p => p.id === id)!.name);
    const expected = screenPoint(view, publicPoints.get(id)!);
    expect(parseFloat(pin.style.left)).toBeCloseTo(expected.left);
    expect(parseFloat(pin.style.top)).toBeCloseTo(expected.top);
    expect(grid.querySelectorAll(".sm-pin").length).toBeGreaterThan(1);
  }
  fireEvent.click(search("망원시장").getByRole("button", { name: /^망원시장/ }));
  await screen.findByText("포포의 팁");
  expect(router.state.location.pathname).toBe(href.placeDetail("market"));
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  // 뒤로 가면 검색하기 전 지도로, 지도에서 보기를 누르면 이 장소의 핀으로 간다.
  await act(() => router.navigate(-1));
  await screen.findByLabelText("추천 장소");
  expect(router.state.location.state.area).toBe(areas.at(-1));
  fireEvent.click(search("망원시장").getByRole("button", { name: /^망원시장/ }));
  fireEvent.click(await screen.findByRole("link", { name: "지도에서 보기" }));
  await screen.findByLabelText("장소 요약");
  const pin = within(screen.getByLabelText("지도 영역")).getByLabelText("망원시장");
  expect([pin.style.left, pin.style.top]).toEqual(["215px", "408px"]);
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("지도 위 목록으로 보기는 보고 있는 동네와 카테고리의 목록을 연다", async () => {
  const router = await visit(paths.discover, { mapArea: "seongsu", area: "seongsu", filter: "먹거리" });
  fireEvent.click(await screen.findByRole("link", { name: "목록으로 보기" }));
  await waitFor(() => expect(router.state.location).toMatchObject({ pathname: href.districtPlaces("seongsu"), state: { filter: "먹거리" } }));
  await act(() => router.navigate(paths.discover, { state: { mapArea: "seoul", filter: "전체" } }));
  fireEvent.click(await screen.findByRole("link", { name: "목록으로 보기" }));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.placeList));
  await act(() => router.navigate(paths.discover, { state: { mapArea: "seoul", filter: "저장한 곳" } }));
  await screen.findByText("아직 저장한 곳이 없어요");
  expect(screen.queryByRole("link", { name: "목록으로 보기" })).toBeNull();
  router.dispose();
});

it.each(["강남 가볼 만한 곳", "강남 추천 맛집", "강남 추천 카페"])("%s 제목을 누르면 추천한 곳만 같은 순서로 보여 준다", async name => {
  const router = await visit(paths.discover, { mapArea: "gangnam", area: "gangnam", expanded: true });
  const link = await screen.findByRole("link", { name });
  const recommended = [...link.closest("section")!.querySelectorAll("strong")].map(place => place.textContent);
  expect(recommended.length).toBeGreaterThan(0);
  fireEvent.click(link);
  await screen.findByRole("heading", { level: 1, name });
  expect(router.state.location.pathname).toBe(href.districtPlaces("gangnam"));
  expect(screen.queryByLabelText("장소 필터")).toBeNull();
  expect([...document.querySelectorAll("[data-place] strong")].map(place => place.textContent)).toEqual(recommended);
  router.dispose();
});

it("동네 버튼은 바로 아래에 목록을 열고, 고른 동네로 옮겨도 카테고리를 유지한다", async () => {
  const router = await visit(paths.discover);
  const button = (name: string) => within(screen.getByLabelText("장소 필터")).getByRole("button", { name });
  const menu = () => within(screen.getByRole("group", { name: "동네 선택" }));
  fireEvent.click(await screen.findByRole("button", { name: "맛집" }));
  await waitFor(() => expect(button("맛집").getAttribute("aria-pressed")).toBe("true"));
  fireEvent.click(button("동네"));
  expect(menu().getAllByRole("button").map(row => row.textContent)).toEqual(["서울 전체", ...areas.map(title)]);
  expect(menu().queryByRole("button", { pressed: true })).toBeNull();
  for (const leave of [
    () => fireEvent.pointerDown(document.body),
    () => fireEvent.keyDown(document.body, { key: "Escape" }),
    () => fireEvent.click(button("동네")),
  ]) {
    leave();
    expect(screen.queryByRole("group", { name: "동네 선택" })).toBeNull();
    fireEvent.click(button("동네"));
  }
  fireEvent.click(menu().getByRole("button", { name: "성수" }));
  await waitFor(() => expect(router.state.location.state).toMatchObject({ mapArea: "seongsu", filter: "먹거리" }));
  expect(screen.queryByRole("group", { name: "동네 선택" })).toBeNull();
  expect(button("성수").style.getPropertyValue("--area-ink")).not.toBe("");
  fireEvent.click(button("성수"));
  expect(menu().getByRole("button", { pressed: true }).textContent).toBe("성수");
  fireEvent.click(menu().getByRole("button", { name: "서울 전체" }));
  await waitFor(() => expect(router.state.location.state).toMatchObject({ mapArea: "seoul", filter: "먹거리" }));
  expect(button("동네").style.getPropertyValue("--area-ink")).toBe("");
  router.dispose();
});

it("발견의 저장한 곳에서 여러 동네를 골라 보고 지도를 움직여도 유지한다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded: true, saved: ["tower", "market", "forest"] }));
  const router = await visit(paths.discover, { filter: "저장한 곳", mapArea: "seoul", group: "all" });
  const area = () => within(document.querySelector<HTMLElement>(".sm-saved header")!).getAllByRole("button")[1];
  const names = () => [...document.querySelectorAll(".sm-saved > div strong")].map(name => name.textContent).sort();
  expect(names()).toEqual(["N서울타워", "망원시장", "서울숲"]);
  expect(area().textContent).toBe("동네");
  fireEvent.click(area());
  const sheet = within(screen.getByRole("dialog", { name: "동네 선택" }));
  fireEvent.click(sheet.getByRole("checkbox", { name: /^남산/ }));
  fireEvent.click(sheet.getByRole("checkbox", { name: /^성수/ }));
  fireEvent.click(sheet.getByRole("button", { name: "2곳 보기" }));
  await waitFor(() => expect(names()).toEqual(["N서울타워", "서울숲"]));
  expect(area().textContent).toBe("남산·성수");
  fireEvent.keyDown(screen.getByLabelText("지도 영역"), { key: "ArrowDown" });
  expect(names()).toEqual(["N서울타워", "서울숲"]);
  router.dispose();
});

it("저장한 곳 시트를 내려도 필터와 저장 핀을 유지하고 다시 올릴 수 있다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded: true, saved: ["tower", "market"], savedIn: { market: "wish" }, savedAlso: { market: ["food"] } }));
  const router = await visit(paths.discover, { mapArea: "seoul" });
  const chip = () => within(screen.getByLabelText("장소 필터")).getByRole("button", { name: "저장한 곳" });
  const pins = () => within(screen.getByLabelText("지도 영역")).getAllByRole("button").map(pin => pin.getAttribute("aria-label"));
  fireEvent.click(chip());
  fireEvent.click(within(await screen.findByLabelText("저장 그룹")).getByRole("button", { name: "맛집 1곳" }));
  await waitFor(() => expect(pins()).toEqual(["망원시장"]));
  // 여러 그룹에 저장한 곳도 보고 있는 그룹의 모양으로 그린다.
  const { mapIcon } = await import("../src/features/discover/ui/mapArt");
  expect(screen.getByRole("button", { name: "망원시장" }).querySelector<HTMLElement>(".sm-saved-shape")?.style.maskImage).toContain(mapIcon("fish"));
  fireEvent.click(screen.getByRole("button", { name: "저장한 곳 닫기" }));
  const handle = await screen.findByRole("button", { name: "저장한 곳 1", expanded: false });
  expect(document.querySelector(".sm-saved")).toBeNull();
  expect(chip().getAttribute("aria-pressed")).toBe("true");
  expect(pins()).toEqual(["망원시장"]);
  expect(screen.getByRole("link", { name: "목록으로 보기" })).toBeTruthy();
  fireEvent.click(handle);
  expect(await screen.findByRole("heading", { name: "맛집 1" })).toBeTruthy();
  fireEvent.click(screen.getByLabelText("지도 영역"));
  await screen.findByRole("button", { name: "저장한 곳 1", expanded: false });
  fireEvent.click(chip());
  await waitFor(() => expect(router.state.location.state.filter).toBe("전체"));
  expect(router.state.location.state.savedFolded).toBeUndefined();
  router.dispose();
});

it("발견의 장소 태그 위에서 휠을 굴리면 선택을 바꾸지 않고 태그 줄만 가로로 이동한다", async () => {
  const router = await visit(paths.discover);
  const strip = await screen.findByLabelText("장소 필터");
  const tag = within(strip).getByRole("button", { name: "맛집" });
  expect(fireEvent.wheel(tag, { deltaY: 80 })).toBe(false);
  expect(strip.scrollLeft).toBe(80);
  fireEvent.wheel(tag, { deltaY: -40 });
  expect(strip.scrollLeft).toBe(40);
  expect(tag.getAttribute("aria-pressed")).toBe("false");
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("발견은 원형 아이콘을 강조하고 동네 필터는 2-13의 픽셀 그림과 선택 캡션을 사용한다", async () => {
  const router = await visit(paths.discover);
  fireEvent.click(search("남산").getByRole("button", { name: "남산 동네 보기" }));
  await waitFor(() => expect(router.state.location.state.mapArea).toBe("namsan"));
  fireEvent.keyDown(screen.getByLabelText("지도 영역"), { key: "ArrowDown" });
  const grid = screen.getByLabelText("지도 영역");
  const map = within(grid);
  const food = within(screen.getByLabelText("장소 필터")).getByRole("button", { name: "맛집" });
  const target = () => map.getByLabelText("101번지 남산돈까스");
  expect(grid.querySelectorAll(".osm-tile-layer canvas")).toHaveLength(tiles(grid).length);
  expect(grid.querySelector(".osm-tile-layer img")).toBeNull();
  expect(map.queryByText(/^\+\d+$/)).toBeNull();
  expect(screen.queryByRole("button", { name: /^(확대|축소)$/ })).toBeNull();
  fireEvent.click(food);
  await waitFor(() => expect(target().dataset.active).toBe("true"));
  expect(target().querySelector(".sm-dot")).toBeTruthy();
  // 다른 카테고리는 숨기지 않고 회색으로 남긴다.
  expect(map.getByLabelText("N서울타워").dataset.active).toBe("false");
  expect(map.getByLabelText("해방촌 신흥시장").dataset.pinCategory).toBe("먹거리");
  fireEvent.click(food);
  await waitFor(() => expect(target().dataset.active).toBe("false"));
  fireEvent.click(search("남산").getByRole("button", { name: "남산 동네 보기" }));
  await waitFor(() => expect(router.state.location.state.mapArea).toBe("namsan"));
  fireEvent.click(food);
  await waitFor(() => expect(target().dataset.active).toBe("true"));
  expect(target().querySelector(".sm-dot .sm-category-icon")).toBeTruthy();
  // 핀은 누른 칩의 아이콘과 같은 색이다.
  const chip = food.querySelector<HTMLElement>(".sm-chip-icon")!.style.getPropertyValue("--chip");
  expect(chip).toBeTruthy();
  expect(target().style.getPropertyValue("--pin-light")).toBe(chip);
  fireEvent.click(target());
  await screen.findByLabelText("장소 요약");
  expect(target().getAttribute("aria-pressed")).toBe("true");
  expect(target().querySelectorAll(".sm-dot")).toHaveLength(1);
  expect(target().querySelector("small")?.textContent).toBe("101번지 남산돈까스");
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it.each([
  ["동네를 골랐을 때", { mapArea: "namsan" }], ["동네를 고르지 않았을 때", {}], ["서울 전체", { mapArea: "seoul" }],
])("%s 카테고리 탭은 그 카테고리만 칩과 같은 아이콘과 색으로 바꾸고 저장한 곳과 숨은 명소는 그대로 둔다", async (_, state) => {
  // N서울타워와 남산골한옥마을은 볼거리이고, 남산골한옥마을만 산책에도 속한다.
  localStorage.setItem(key, JSON.stringify({ onboarded: true, saved: ["tower", "hanok"], savedIn: { tower: "wish", hanok: "wish" } }));
  const router = await visit(paths.discover, state);
  const grid = screen.getByLabelText("지도 영역");
  const pins = () => [...grid.querySelectorAll<HTMLElement>(".sm-pin")];
  const mask = (root: Element, selector: string) => root.querySelector<HTMLElement>(selector)?.style.maskImage;
  const filters = within(screen.getByLabelText("장소 필터"));
  for (const name of ["맛집", "카페·바", "가볼 만한 곳", "산책로"]) {
    fireEvent.click(filters.getByRole("button", { name }));
    const chip = await filters.findByRole("button", { name, pressed: true });
    expect(pins().length).toBeGreaterThan(0);
    const active = pins().filter(pin => pin.dataset.active === "true");
    expect(active.length).toBeGreaterThan(0);
    const icons = active.flatMap(pin => mask(pin, ".sm-dot .sm-category-icon") ?? []);
    expect(new Set([...icons, mask(chip, ".sm-chip-icon")]).size).toBe(1);
    const plain = pins().filter(pin => pin.dataset.active !== "true" && pin.dataset.secret !== "true" && pin.dataset.saved !== "true");
    expect(plain.every(pin => !pin.style.getPropertyValue("--pin-light"))).toBe(true);
    expect(pins().some(pin => pin.dataset.secret === "true")).toBe(true);
    // 서울 전체에서는 회색 핀과 이름을 숨긴다.
    if ("mapArea" in state && state.mapArea === "seoul") {
      expect(plain).toEqual([]);
      expect(grid.querySelector(".sm-pin small")).toBeNull();
    }
    if ("mapArea" in state && state.mapArea === "namsan") {
      const saved = pins().filter(pin => pin.dataset.saved === "true").map(pin => pin.getAttribute("aria-label"));
      expect(new Set(saved)).toEqual(new Set(["N서울타워", "남산골한옥마을"]));
      expect(plain.length).toBeGreaterThan(0);
    }
  }
  fireEvent.click(filters.getByRole("button", { name: "숨은 명소" }));
  await filters.findByRole("button", { name: "숨은 명소", pressed: true });
  expect(pins().length).toBeGreaterThan(0);
  expect(pins().every(pin => pin.dataset.secret === "true")).toBe(true);
  router.dispose();
});

it("겹친 핀은 배율을 유지하고 장소별 카드를 바로 보여 주며 두 번째 카드에서도 상세로 간다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const grid = screen.getByLabelText("지도 영역");
  const zoom = () => tiles(grid)[0].split("/")[0];
  const before = zoom();
  const market = within(grid).getByLabelText("해방촌 신흥시장");
  expect(market.getAttribute("aria-description")).toContain("오잇");
  fireEvent.click(market);
  const dialog = within(await screen.findByRole("dialog", { name: "주변 장소" }));
  expect(zoom()).toBe(before);
  expect(parseFloat(market.style.left)).toBeCloseTo(215);
  expect(parseFloat(market.style.top)).toBeCloseTo(408);
  const cards = dialog.getAllByRole("article");
  // 겹친 핀에 개수는 적지 않는다.
  expect(cards.length).toBeGreaterThan(1);
  expect(market.getAttribute("aria-haspopup")).toBe("dialog");
  expect(market.textContent).toBe("해방촌 신흥시장");
  expect(within(cards[0]).getByRole("button", { name: "해방촌 신흥시장" })).toBeTruthy();
  const second = within(cards[1]);
  expect(dialog.getByRole("article", { name: "오잇" })).toBeTruthy();
  const place = places.find(p => p.name === "해방식당")!;
  expect(second.getByRole("link", { name: "길찾기" }).getAttribute("href")).toBe(place.mapUrl);
  fireEvent.click(second.getByRole("button", { name: place.name }));
  await waitFor(() => expect(router.state.location.pathname).toBe(href.placeDetail(place.id)));
  await act(() => router.navigate(-1));
  expect(await screen.findByRole("article", { name: place.name })).toBeTruthy();
  router.dispose();
});

it("묶음 카드를 세 단계로 조절한 뒤 단일 핀인 잠두봉으로 바로 전환하고 지도를 눌러 닫는다", async () => {
  localStorage.setItem(key, JSON.stringify({
    onboarded: true, best: { "1-1": 1, "1-2": 1, "1-3": 1, "5-1": 1 },
  }));
  vi.mocked(fetchMapPoints).mockResolvedValueOnce(publicPoints);
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const map = within(screen.getByLabelText("지도 영역"));
  fireEvent.click(await map.findByLabelText("클리프 서울"));
  const panel = await screen.findByRole("dialog");
  const grip = within(panel).getByRole("button", { expanded: true });
  expect(within(panel).getAllByRole("article").length).toBeGreaterThan(1);
  for (const step of ["2", "0", "1"]) {
    fireEvent.click(grip);
    expect(panel.dataset.step).toBe(step);
    expect(grip.getAttribute("aria-expanded")).toBe(String(step !== "0"));
  }
  expect(within(panel).getByRole("article", { name: "클리프 서울" })).toBeTruthy();
  fireEvent.click(await map.findByLabelText("잠두봉 포토아일랜드"));
  const card = within(await screen.findByLabelText("장소 요약"));
  expect(card.getByRole("button", { name: "잠두봉 포토아일랜드" })).toBeTruthy();
  expect(card.queryByText("클리프 서울")).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByLabelText("지도 영역"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  expect(router.state.location.state?.focus).toBeUndefined();
  router.dispose();
});

it("다른 핀이나 검색을 선택하면 이전 카드가 닫히고 검색을 취소해도 다시 나오지 않는다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const map = within(screen.getByLabelText("지도 영역"));
  fireEvent.click(map.getByLabelText("N서울타워"));
  await screen.findByLabelText("장소 요약");
  fireEvent.click(map.getByLabelText("남산케이블카"));
  const card = within(await screen.findByLabelText("장소 요약"));
  expect(card.getByRole("button", { name: "남산케이블카" })).toBeTruthy();
  expect(card.queryByText("N서울타워")).toBeNull();
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  expect(screen.queryByLabelText("검색 결과")).toBeNull();
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  fireEvent.click(screen.getByLabelText("검색 닫기"));
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  router.dispose();
});

it("다른 탭을 눌렀다가 숨은 명소를 눌러도 보던 위치와 배율을 유지한다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const grid = screen.getByLabelText("지도 영역");
  const filters = within(screen.getByLabelText("장소 필터"));
  const secrets = () => [...grid.querySelectorAll<HTMLElement>('.sm-pin[data-secret="true"]')].map(pin => [pin.style.left, pin.style.top]);
  const settle = () => act(() => new Promise(resolve => setTimeout(resolve, 600)));
  // 장소 자료가 갱신된 뒤의 위치를 기준으로 한다.
  await settle();
  const before = secrets();
  expect(before.length).toBeGreaterThan(0);
  for (const name of ["맛집", "숨은 명소"]) {
    fireEvent.click(filters.getByRole("button", { name }));
    await filters.findByRole("button", { name, pressed: true });
    // 지도가 움직인다면 시작했을 시간을 기다린다.
    await settle();
    expect(secrets()).toEqual(before);
  }
  router.dispose();
});

it("겹친 핀도 하나씩 그려 저장한 곳에만 저장 표시를 한다", async () => {
  // 같은 카테고리는 겹쳐도 모두 보인다.
  localStorage.setItem(key, JSON.stringify({ saved: ["market-shinheung"] }));
  const router = await visit(paths.discover, { mapArea: "namsan", filter: places.find(p => p.id === "oit")!.category });
  const map = within(screen.getByLabelText("지도 영역"));
  const market = map.getByLabelText("해방촌 신흥시장"), neighbor = map.getByLabelText("오잇");
  expect(market.getAttribute("aria-description")).toContain("오잇");
  expect(market.dataset.saved).toBe("true");
  expect(neighbor.dataset.saved).toBe("false");
  // 저장한 핀을 나중에 그려 위에 놓는다.
  expect(neighbor.compareDocumentPosition(market) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  // 뒤에 있는 핀을 눌러도 그 장소부터 보여 준다.
  fireEvent.click(neighbor);
  const cards = within(await screen.findByRole("dialog", { name: "주변 장소" })).getAllByRole("article");
  expect(within(cards[0]).getByRole("button", { name: "오잇" })).toBeTruthy();
  router.dispose();
});

it("네 카테고리의 저장 핀은 선택하고 닫아도 저장 모양을 그대로 보여 준다", async () => {
  const ids = ["library", "mokmyeok", "comfortable", "park"];
  localStorage.setItem(key, JSON.stringify({ saved: ids }));
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const map = within(screen.getByLabelText("지도 영역"));
  for (const id of ids) {
    const place = places.find(p => p.id === id)!;
    const pin = () => map.getByRole("button", { name: place.name });
    expect(pin().querySelector(".sm-dot .sm-saved-shape"), place.name).toBeTruthy();
    fireEvent.click(pin());
    const sheet = within(await screen.findByLabelText("장소 요약"));
    expect(sheet.getByRole("button", { name: place.name })).toBeTruthy();
    expect(pin().querySelector(".sm-dot .sm-saved-shape")).toBeTruthy();
    expect(pin().querySelector("img, .sm-saved-badge")).toBeNull();
    fireEvent.click(sheet.getByRole("button", { name: "닫기" }));
    expect(pin().querySelector(".sm-dot .sm-saved-shape")).toBeTruthy();
  }
  router.dispose();
});

it("여러 단계를 연속 확대할 때 완성된 지도만 유지하고 늦게 끝난 중간 배율을 버린다", async () => {
  const draw = vi.mocked(drawMapTile);
  const pending = new Map<number, (() => void)[]>();
  draw.mockImplementation((_canvas, _x, _y, zoom) => new Promise<void>(resolve => {
    if (!pending.has(zoom)) pending.set(zoom, []);
    pending.get(zoom)!.push(resolve);
  }));
  const complete = async (zoom: number) => {
    await act(async () => { pending.get(zoom)!.forEach(resolve => resolve()); });
    await act(async () => { await new Promise(requestAnimationFrame); });
  };
  try {
    const router = await visit(paths.discover);
    const grid = screen.getByLabelText("지도 영역");
    const levels = () => Array.from(grid.querySelectorAll<HTMLElement>("[data-tile-level]"), el => Number(el.dataset.tileLevel));
    const start = levels()[0];
    await complete(start);
    const first = grid.querySelector("canvas.osm-tile");
    fireEvent.keyDown(grid, { key: "+" });
    fireEvent.keyDown(grid, { key: "+" });
    expect(levels()).toEqual([start, start + 2]);
    expect(first?.isConnected).toBe(true);
    await complete(start + 2);
    await complete(start + 1);
    expect(levels()).toEqual([start + 2]);
    expect(first?.isConnected).toBe(false);
    router.dispose();
  } finally {
    draw.mockReset();
  }
});

it("지도를 이동해도 화면에 남은 타일의 캔버스는 다시 그리지 않는다", async () => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  const initial = Array.from(grid.querySelectorAll<HTMLCanvasElement>("canvas.osm-tile"));
  fireEvent.keyDown(grid, { key: "ArrowLeft" });
  const reused = initial.filter(canvas => canvas.isConnected);
  expect(reused.length).toBeGreaterThan(0);
  for (const canvas of reused) {
    expect(vi.mocked(drawMapTile).mock.calls.filter(([target]) => target === canvas)).toHaveLength(1);
  }
  router.dispose();
});

it("발견 지도에서 타일이 실패하면 지명 이미지 없이 같은 좌표로 재시도한다", async () => {
  const draw = vi.mocked(drawMapTile);
  draw.mockRejectedValueOnce(new Error("offline"));
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  const retry = await within(grid).findByRole("button", { name: "다시 시도" });
  const [failed, x, y, zoom] = draw.mock.calls[0];
  expect(grid.querySelector(".osm-tile-layer img")).toBeNull();
  draw.mockClear().mockResolvedValueOnce(undefined);
  await act(async () => { fireEvent.click(retry); });
  const [restored] = draw.mock.calls[0];
  expect(restored.dataset.tile).toBe(failed.dataset.tile);
  expect(draw).toHaveBeenCalledWith(restored, x, y, zoom, expect.any(AbortSignal));
  expect(grid.querySelector(".osm-tile-layer img")).toBeNull();
  expect(within(grid).queryByRole("button", { name: "다시 시도" })).toBeNull();
  router.dispose();
});

it.each(["한 번 허용", "앱을 사용하는 동안 허용"])("서울 밖에서 %s하면 안내를 띄우고 남산 지도를 보여 준다", async choice => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  const namsan = visibleTiles(districtView("namsan", publicPoints)).map(tile => tile.id);
  fireEvent.click(search("성수").getByRole("button", { name: "성수 동네 보기" }));
  await waitFor(() => expect(router.state.location.state.area).toBe("seongsu"));
  vi.mocked(navigator.geolocation.getCurrentPosition).mockImplementationOnce(success =>
    success({ coords: { latitude: 35.1796, longitude: 129.0756, accuracy: 10 } } as GeolocationPosition));
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText(choice));
  expect((await screen.findByText("서울 외 지역입니다")).closest("[role=status]")).toBeTruthy();
  expect(tiles(grid)).toEqual(namsan);
  expect(screen.getByText("남산 코스 보기")).toBeTruthy();
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(navigator.geolocation.watchPosition).not.toHaveBeenCalled();
  expect(JSON.stringify([localStorage, router.state.location])).not.toMatch(/35\.1796|129\.0756/);
  router.dispose();
});

it("따라가는 중에 서울을 벗어나면 추적을 멈추고 남산으로 돌아온다", async () => {
  const router = await visit(paths.discover);
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("앱을 사용하는 동안 허용"));
  await screen.findByLabelText("포포 · 내 위치");
  const watch = vi.mocked(navigator.geolocation.watchPosition).mock.calls[0][0];
  act(() => watch({ coords: { latitude: 37.4201, longitude: 127.1265, accuracy: 9 } } as GeolocationPosition));
  expect(await screen.findByText("서울 외 지역입니다")).toBeTruthy();
  expect(navigator.geolocation.clearWatch).toHaveBeenCalledWith(42);
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(tiles(screen.getByLabelText("지도 영역"))).toEqual(visibleTiles(districtView("namsan", publicPoints)).map(t => t.id));
  router.dispose();
});

it("서울 지도에서 이동과 확대, 내 위치 복귀, 필터와 목록 전환을 지원한다", async () => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  const initial = districtView("namsan", publicPoints);
  expect(tiles(grid)).toEqual(visibleTiles(initial).map(tile => tile.id));
  expect(within(grid).getByLabelText("N서울타워")).toBeTruthy();
  expect(screen.getByRole("link", { name: "남산 코스 보기" })).toBeTruthy();
  fireEvent.doubleClick(grid);
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  expect(Number(tiles(grid)[0].split("/")[0])).toBe(initial.zoom + 1);
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("앱을 사용하는 동안 허용"));
  await screen.findByLabelText("포포 · 내 위치");
  const move = vi.mocked(navigator.geolocation.watchPosition).mock.calls[0][0];
  const gangnam = { lat: 37.4979, lng: 127.0276 };
  act(() => move({ coords: { latitude: gangnam.lat, longitude: gangnam.lng, accuracy: 9 } } as GeolocationPosition));
  expect(tiles(grid)).toEqual(visibleTiles(project(gangnam, 16)).map(tile => tile.id));
  expect(screen.getByLabelText("포포 · 내 위치").style.left).toBe("215px");
  // 포포만 시트로 돌아가고 보던 지도는 그대로다. 다시 누르면 묻지 않고 바로 따라간다.
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(tiles(grid)).toEqual(visibleTiles(project(gangnam, 16)).map(tile => tile.id));
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(screen.queryByText("한 번 허용")).toBeNull();
  await screen.findByLabelText("포포 · 내 위치");
  expect(navigator.geolocation.watchPosition).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(search("남산").getByRole("button", { name: "남산 동네 보기" }));
  const filters = within(screen.getByLabelText("장소 필터"));
  expect(filters.getAllByRole("button").map((b) => b.textContent)).toEqual([
    "남산",
    "저장한 곳",
    "숨은 명소",
    "맛집",
    "카페·바",
    "가볼 만한 곳",
    "산책로",
  ]);
  fireEvent.click(filters.getByRole("button", { name: "맛집" }));
  await filters.findByRole("button", { name: "맛집", pressed: true });
  fireEvent.click(screen.getByRole("button", { name: /^맛집 \d+/ }));
  fireEvent.click(await screen.findByRole("link", { name: "목록으로 보기" }));
  await findListed("훈훈호떡");
  expect(screen.queryByText("N서울타워")).toBeNull();
  expect(router.state.location).toMatchObject({
    pathname: paths.placeList,
    state: { filter: "먹거리" },
    search: "",
  });
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByRole("button", { name: "맛집", pressed: true });
  router.dispose();
});

it("추천과 필터 목록은 실사가 도착하기 전에도 사진 자리에 도트를 표시하지 않는다", async () => {
  const photos = await import("../src/features/places/data/photos");
  const request = vi.spyOn(photos, "getPlacePhoto").mockReturnValue(new Promise(() => {}));
  const router = await visit(paths.discover, { mapArea: "namsan" });
  try {
    const sheet = screen.getByLabelText("추천 장소");
    fireEvent.click(within(sheet).getByText("이런 곳 어때요?"));
    await within(sheet).findByText("남산 하루 코스");
    expect(request).toHaveBeenCalled();
    expect(sheet.querySelector("h3 + div [data-image-kind='pixel']")).toBeNull();
    expect(sheet.querySelector("a[href*='/courses/'] > span:first-child [data-image-kind='pixel']")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "맛집" }));
    fireEvent.click(within(sheet).getByRole("button", { name: /^맛집 / }));
    await waitFor(() => expect(sheet.querySelector(".sm-recommendation")).toBeTruthy());
    expect(sheet.querySelector(".sm-recommendation [data-image-kind='pixel']")).toBeNull();
  } finally {
    request.mockRestore();
    router.dispose();
  }
});

it("카테고리 목록의 저장 버튼은 별이고 누르면 그룹을 골라 저장한다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded: true }));
  const router = await visit(paths.discover, { mapArea: "namsan", filter: "카페/바", expanded: true });
  const { mapIcon, outlineIcon } = await import("../src/features/discover/ui/mapArt");
  const sheet = within(screen.getByLabelText("추천 장소"));
  const save = await sheet.findByRole("button", { name: "카페 피크닉 저장" });
  const mask = () => save.querySelector("i")!.style.maskImage;
  expect(mask()).toContain(outlineIcon("star"));
  fireEvent.click(save);
  const dialog = within(await screen.findByRole("dialog", { name: "어디에 저장할까냥?" }));
  // 그룹을 고르기 전에는 저장하지 않는다.
  expect(mask()).toContain(outlineIcon("star"));
  fireEvent.click(dialog.getByRole("checkbox", { name: /맛집/ }));
  fireEvent.click(dialog.getByRole("button", { name: "저장" }));
  await waitFor(() => expect(mask()).toContain(mapIcon("fish")));
  expect(save.getAttribute("aria-label")).toBe("카페 피크닉 저장 그룹 변경");
  router.dispose();
});

it("남산의 추천과 저장 모양은 실제 개방 기록과 일치하고 테마 코스도 남산에 남는다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded:true, best:{ "1-1":1 }, saved:["hanok"], savedIn:{ hanok:"food" } }));
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const sheet = within(screen.getByLabelText("추천 장소"));
  expect(sheet.getByText("남산 코스 보기")).toBeTruthy();
  fireEvent.click(sheet.getByText("이런 곳 어때요?"));
  await sheet.findByText("남산 하루 코스");
  expect(screen.queryByLabelText("내 위치")).toBeNull();
  const rows = screen.getByLabelText("추천 장소").querySelectorAll("h3 + div strong");
  expect([...rows].slice(0, 3).map(r => r.textContent)).toEqual(["남산골한옥마을", "잠두봉 포토아일랜드", "N서울타워"]);
  expect(sheet.queryByText("망원시장")).toBeNull();
  expect(sheet.queryByText("다산성곽길")).toBeNull();
  const { mapIcon } = await import("../src/features/discover/ui/mapArt");
  const save = sheet.getByLabelText("남산골한옥마을 저장 그룹 변경");
  expect(save.querySelector("i")!.style.maskImage).toContain(mapIcon("fish"));
  fireEvent.click(save);
  fireEvent.click(await screen.findByRole("checkbox", { name:/맛집 1곳/ }));
  fireEvent.click(screen.getByRole("checkbox", { name:/쉬어 갈 곳 0곳/ }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "저장" }));
  expect(save.querySelector("i")!.style.maskImage).toContain(mapIcon("cat"));
  // 끌기용 transform이 걸린 시트 밖에 떠야 화면 기준으로 자리를 잡는다.
  const toast = (await screen.findByText(/에 찜했다냥!/)).closest(".sm-toast")!;
  expect(toast.closest(".sm-map")).toBeNull();
  fireEvent.click(sheet.getByText("비 오는 날 가기 좋은 곳"));
  await screen.findByText("남산도서관");
  expect(screen.getByText("카페 피크닉")).toBeTruthy();
  expect(screen.queryByText("코엑스")).toBeNull();
  router.dispose();
});

it("추천 시트의 코스 보기는 동네 페이지로, 열린 숨은 명소는 요약으로 연결하고 닫을 때 보던 시트로 돌아온다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded:true, best:{ "1-1":1 } }));
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const sheet = () => within(screen.getByLabelText("추천 장소"));
  const course = () => sheet().getByRole("link", { name:"남산 코스 보기" });
  expect(course().getAttribute("href")).toBe(href.district("namsan"));
  fireEvent.click(sheet().getByText("이런 곳 어때요?"));
  await sheet().findByText("남산 하루 코스");
  fireEvent.click(sheet().getByText("잠두봉 포토아일랜드"));
  const detail = within(await screen.findByLabelText("장소 요약"));
  expect(detail.getByRole("button", { name:"잠두봉 포토아일랜드" })).toBeTruthy();
  fireEvent.click(detail.getByLabelText("닫기"));
  await screen.findByText("남산 하루 코스");
  fireEvent.click(course());
  await waitFor(() => expect(router.state.location.pathname).toBe(href.district("namsan")));
  // 동네 페이지는 시트와 같은 코스 3개를 같은 순서로 보여 주고, 누르면 그 동네의 코스가 열린다.
  const section = (await screen.findByRole("heading", { name: "남산 코스 3" })).closest("section")!;
  const links = within(section).getAllByRole("link");
  expect(links.map(link => link.getAttribute("href"))).toEqual(["namsan", "rain", "hidden"].map(href.course));
  expect(links.map(link => link.querySelector("strong")!.textContent)).toEqual(["남산 하루 코스", "비 오는 날 가기 좋은 곳", "남산 숨은 명소"]);
  fireEvent.click(links[1]);
  await screen.findByText("남산도서관");
  expect(router.state.location.state?.area).toBe("namsan");
  router.dispose();
});

it("접힌 시트를 열고 코스로 이동한 뒤 돌아와 지도를 누르면 다시 닫힌다", async () => {
  const router = await visit(paths.discover);
  fireEvent.click(search("망원").getByRole("button", { name: "망원동 동네 보기" }));
  await screen.findByText("망원동 코스 보기");
  const handle = screen.getByRole("button", { name: "이런 곳 어때요?" });
  expect(handle.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByText("서울 사람처럼 보내는 하루")).toBeNull();
  fireEvent.click(handle);
  fireEvent.click(await screen.findByText("서울 사람처럼 보내는 하루"));
  await screen.findByText("망리단길");
  expect(router.state.location.pathname).toBe("/discover/courses/mangwon");
  fireEvent.click(screen.getByText("망원한강공원"));
  expect((await screen.findByLabelText("장소 요약")).textContent).toContain("망원한강공원");
  expect(router.state.location).toMatchObject({ pathname:paths.discover, state:{ focus:"river", mapArea:"mangwon" } });
  await act(() => router.navigate(-1));
  fireEvent.click(await screen.findByText("발견 지도에서 보기"));
  const area = screen.getByLabelText("지도 영역");
  const route = within(area).getByRole("group", { name: "코스 방문 순서" });
  const pins = courseMapStops(courseStops("mangwon"), publicPoints);
  const view = courseMapView(pins, viewport, 198, discoveryLayout(viewport).collapsed - 66)!;
  expect(tiles(area)).toEqual(visibleTiles(view).map(t => t.id));
  expect(route.querySelectorAll("line")).toHaveLength(pins.length - 1);
  for (const { place, point, number } of pins) {
    const marker = within(route).getByRole("button", { name: `${number}. ${place.name}` });
    expect(parseFloat(marker.style.left)).toBeCloseTo(screenPoint(view, point).left);
    expect(parseFloat(marker.style.top)).toBeCloseTo(screenPoint(view, point).top);
  }
  fireEvent.click(within(route).getByRole("button", { name: "7. 망원한강공원" }));
  await screen.findByLabelText("장소 요약");
  expect(router.state.location.state).toMatchObject({ course: "mangwon", focus: "river" });
  const courseEntry = router.state.location.key;
  fireEvent.click(screen.getByLabelText("망원한강공원 장소 정보 펼치기"));
  fireEvent.click(await screen.findByText("지도에서 보기"));
  await screen.findByLabelText("장소 요약");
  expect(router.state.location.key).toBe(courseEntry);
  expect(screen.getByRole("button", { name: "7. 망원한강공원", pressed: true })).toBeTruthy();
  const resumedArea = screen.getByLabelText("지도 영역");
  await act(() => router.navigate(-1));
  expect(within(resumedArea).getByRole("button", { name: "7. 망원한강공원" }).getAttribute("aria-pressed")).toBe("false");
  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  await screen.findByText("비 오는 날 가기 좋은 곳");
  fireEvent.click(screen.getByLabelText("지도 영역"));
  await screen.findByRole("button", { name: "이런 곳 어때요?", expanded: false });
  expect(within(screen.getByLabelText("추천 장소")).queryByText("망원시장")).toBeNull();
  expect(within(screen.getByLabelText("지도 영역")).getByLabelText("망원시장")).toBeTruthy();
  router.dispose();
});

it("도감에서 승차권을 열어도 게임 카드 수와 기존 저장 데이터를 변경하지 않는다", async () => {
  localStorage.setItem(key, JSON.stringify({ gift: true, onboarded: true, saved: ["tower"] }));
  const router = await visit(paths.collection);
  fireEvent.click(await screen.findByText("서울행 승차권"));
  expect(screen.getByRole("dialog", { name: "서울행 승차권" })).toBeTruthy();
  expect(screen.getByText("0 / 46")).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ gift: true, saved: ["tower"] });
  router.dispose();
});

it("회로에서 잠긴 동네를 요청해도 게임을 노출하지 않고 안내한다", async () => {
  const router = await visit(paths.recovery);
  expect(document.querySelector(".rm-recovery > strong")?.textContent).toBe("0%");
  fireEvent.click(screen.getByLabelText("성수 게임 0 / 3"));
  expect((await screen.findByRole("status")).textContent).toContain("4-1 서울숲 따릉이 단계는 안개에 덮여");
  expect(screen.queryByText("4-1 서울숲 따릉이")).toBeNull();
  expect(router.state.location).toMatchObject({ pathname: paths.gameList, state: { chapter: 4 } });
  router.dispose();
});

it("단일 지도에서 장소를 열고 정보와 저장 상태를 공유한다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  expect(screen.queryByLabelText("남산 둘러보기")).toBeNull();
  expect(screen.getAllByRole("main")).toHaveLength(1);
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  fireEvent.click(await within(screen.getByLabelText("추천 장소")).findByText("N서울타워"));
  const card = within(await screen.findByLabelText("장소 요약"));
  expect(router.state.location).toMatchObject({ pathname:paths.discover, search:"", state:{ focus:"tower" } });
  fireEvent.click(card.getByText("저장"));
  fireEvent.click(await screen.findByRole("checkbox", { name:/가고 싶은 곳 0곳/ }));
  expect(card.queryByText("저장됨")).toBeNull();
  fireEvent.click(within(screen.getByRole("dialog", { name: "어디에 저장할까냥?" })).getByRole("button", { name: "저장" }));
  expect(await card.findByText("저장됨")).toBeTruthy();
  fireEvent.click(card.getByLabelText("닫기"));
  await screen.findByLabelText("N서울타워 저장 그룹 변경");
  await act(() => router.navigate(href.place("tower")));
  expect(await within(await screen.findByLabelText("장소 요약")).findByText("저장됨")).toBeTruthy();
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { focus: "tower" } });
  await act(() => router.navigate(paths.saved));
  expect(screen.getByText("N서울타워")).toBeTruthy();
  router.dispose();
});

it("서울 전체 보기에서 다섯 권역의 대표 핀을 가운데에 맞추고 새로 열어도 같은 구도를 유지한다", async () => {
  // 일반 장소는 서울 전체에서 숨기므로 저장해 두고 위치를 본다.
  localStorage.setItem(key, JSON.stringify({ onboarded: true, saved: ["market", "tower", "coex", "forest", "euljiro-01"] }));
  const router = await visit(paths.discover);
  search("서울");
  fireEvent.click(screen.getByRole("button", { name: "지도로 서울 전체 보기" }));
  const positions = () => {
    const map = within(screen.getByLabelText("지도 영역"));
    return ["market", "tower", "coex", "forest", "euljiro-01"].map(id => {
      const pin = map.getByRole("button", { name: places.find(p => p.id === id)!.name });
      return { x: parseFloat(pin.style.left), y: parseFloat(pin.style.top) };
    });
  };
  const pins = positions();
  const xs = pins.map(pin => pin.x), ys = pins.map(pin => pin.y);
  expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(viewport.width);
  expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(185 + discoveryLayout(viewport).collapsed - 64, 1);
  expect(pins.every(pin => pin.x >= 39 && pin.x <= 391 && pin.y >= 185 && pin.y <= discoveryLayout(viewport).collapsed - 64)).toBe(true);
  expect(pins[0].x).toBeGreaterThanOrEqual(39);
  const state = router.state.location.state;
  router.dispose();
  cleanup();
  const reopened = await visit(paths.discover, state);
  expect(positions()).toEqual(pins);
  reopened.dispose();
});

it("보류된 훈훈호떡은 기본 추천과 핀에서 빼고 원본과 획득 카드는 유지한다", async () => {
  localStorage.setItem(
    key,
    JSON.stringify({
      onboarded: true,
      viewedChapters: [1],
      best: { "1-1": 1, "1-2": 1, "1-3": 1, "5-1": 1, "2-1": 1 },
    }),
  );
  const router = await visit(paths.discover);
  expect(within(screen.getByLabelText("지도 영역")).queryByRole("button", { name: "훈훈호떡" })).toBeNull();
  search("서울");
  fireEvent.click(screen.getByRole("button", {name:"지도로 서울 전체 보기"}));
  await screen.findByLabelText(/서울 전체 보기 · 열린 곳/);
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  await screen.findByText("망원시장");
  expect(screen.queryByText("훈훈호떡")).toBeNull();
  fireEvent.click(screen.getByLabelText(/서울 전체 보기 · 열린 곳/));
  fireEvent.click(await findListed("훈훈호떡"));
  fireEvent.click(await screen.findByRole("button", { name: /같이 받은 물건 카드/ }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
  expect(router.state.location).toMatchObject({ pathname: "/places/hotteok", search: "" });
  router.dispose();
});

it("강변의 잠긴 벤치는 게임으로, 망원시장은 장소 요약과 발견 지도로 이어진다", async () => {
  // 남산을 모두 깨서 망원동이 열린 상태
  localStorage.setItem(key, JSON.stringify({ onboarded: true, best: { "1-1": 1, "1-2": 1, "1-3": 1 } }));
  const router = await visit(paths.discover);
  expect(within(screen.getByLabelText("지도 영역")).queryByLabelText(/한강을 바라보는 옛 정자/)).toBeNull();
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  fireEvent.click(search("한강을 바라보는 옛 정자").getByRole("button", { name: /한강을 바라보는 옛 정자/ }));
  const open = await screen.findByText("게임으로 열기");
  expect(open.getAttribute("href")).toBe(href.tutorial("2-2"));
  expect(
    within(
      screen.getByRole("heading", { name: /한강을 바라보는 옛 정자/ }).closest("section")!,
    ).getByText(/2-2 한강 라면을 깨면/),
  ).toBeTruthy();
  fireEvent.click(open);
  await waitFor(() => expect(router.state.location.pathname).toBe(href.tutorial("2-2")));
  expect(screen.queryByTitle(/미니게임/)).toBeNull();
  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  search("서울");
  fireEvent.click(screen.getByRole("button", { name:"지도로 서울 전체 보기" }));
  await screen.findByLabelText(/서울 전체 보기 · 열린 곳/);
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  fireEvent.click(await within(screen.getByLabelText("추천 장소")).findByText("망원시장"));
  expect(within(await screen.findByLabelText("장소 요약")).getByRole("button", { name: "망원시장" })).toBeTruthy();
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { focus: "market" } });
  router.dispose();
});

it("발견 지도에서는 게임으로 연 숨은 명소만 이름을 표시하고 검색에서 모든 동네로 연결한다", async () => {
  const router = await visit(paths.discover, { mapArea: "mangwon", filter: "숨은 명소" });
  const grid = () => within(screen.getByLabelText("지도 영역"));
  expect(grid().queryByRole("button", { name: "망원정" })).toBeNull();
  const { finish, finishComic } = await import("../src/features/progress");
  const { games } = await import("../src/features/games");
  act(() => {
    for (const g of games.filter((g) => g.chapter === 1))
      finish(g, g.code, { stars: 1, score: 500, unit: "점" });
    finishComic(1);
    for (const g of games.filter((g) => ["2-1", "2-2"].includes(g.code)))
      finish(g, g.code, { stars: 1, score: 500, unit: "점" });
  });
  expect(grid().getByRole("button", { name: "망원정" }).getAttribute("aria-haspopup")).toBeNull();
  expect(grid().queryByRole("button", { name: "서울함공원" })).toBeNull();
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  expect(screen.queryByLabelText("검색 결과")).toBeNull();
  expect(search("서울").getAllByRole("button", { name: /동네 보기$/ })).toHaveLength(areas.length);
  router.dispose();
});

it("MY에서 안내를 생략하면 내 위치를 바로 한 번만 확인하고 따라가지 않는다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded: true, location: true }));
  const router = await visit(paths.discover);
  expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled();
  fireEvent.click(screen.getByLabelText("내 위치"));
  await screen.findByLabelText("포포 · 내 위치");
  expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledOnce();
  expect(navigator.geolocation.watchPosition).not.toHaveBeenCalled();
  router.dispose();
});

it.each(["한 번 허용", "앱을 사용하는 동안 허용"])("%s을 고르면 포포가 나오고 지도를 옮겨도 시트 위에 또 나오지 않는다", async choice => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText(choice));
  const popo = () => screen.getByLabelText("포포 · 내 위치").querySelector("img")!.src;
  await screen.findByLabelText("포포 · 내 위치");
  const color = popo();
  expect(color).toContain("/v8/explore/popo-");
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  expect(popo()).toBe(color);
  expect(screen.getByLabelText("추천 장소").firstElementChild!.className).toBe("sm-handle");
  router.dispose();
});

function touchDevice(sensor: object) {
  const original = window.matchMedia;
  vi.stubGlobal("matchMedia", (query: string) => query === "(pointer: coarse)" ? { matches: true } : original(query));
  vi.stubGlobal("DeviceOrientationEvent", sensor);
}
const turn = (heading: number) => act(async () => {
  // 포포가 나타난 뒤 센서를 듣기 시작할 때까지 기다린다.
  await act(async () => {});
  window.dispatchEvent(Object.assign(new Event("deviceorientation"), { webkitCompassHeading: heading, alpha: 0, absolute: false }));
});

it("내 위치를 누를 때마다 위치, 방향, 시트 순서로 넘어가고 포포가 시트로 달려 돌아간다", async () => {
  const requestPermission = vi.fn().mockResolvedValue("granted");
  touchDevice({ requestPermission });
  const router = await visit(paths.discover);
  const button = screen.getByLabelText("내 위치");
  expect(button.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(button);
  fireEvent.click(await screen.findByText("한 번 허용"));
  const here = await screen.findByLabelText("포포 · 내 위치");
  expect(button.getAttribute("aria-pressed")).toBe("true");
  await turn(90);
  expect(here.querySelector("[data-turned]")).toBeNull();
  // 방향은 한 번 더 누를 때 처음 묻는다.
  expect(requestPermission).not.toHaveBeenCalled();
  expect(button.hasAttribute("data-looking")).toBe(false);
  await act(async () => { fireEvent.click(button); });
  expect(requestPermission).toHaveBeenCalledOnce();
  expect(button.hasAttribute("data-looking")).toBe(true);
  await turn(90);
  // 지도가 18도 돌아가 있어 동쪽은 화면의 오른쪽보다 조금 아래다.
  const popo = here.querySelector<HTMLElement>("[data-turned]")!;
  expect(popo.style.getPropertyValue("--turn")).toBe("108deg");
  expect(parseFloat(popo.style.getPropertyValue("--look-x"))).toBeGreaterThan(1.8);
  expect(parseFloat(popo.style.getPropertyValue("--look-y"))).toBeGreaterThan(0);
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  const back = document.querySelector<HTMLElement>(".sm-sheet [data-returns]")!;
  expect(back.style.getPropertyValue("--from-x")).toMatch(/px$/);
  // jsdom에는 AnimationEvent가 없어 React가 webkit 이름으로 듣는다.
  fireEvent(back, new Event("webkitAnimationEnd", { bubbles: true }));
  expect(document.querySelector("[data-returns]")).toBeNull();
  router.dispose();
});

it.each(["한 번 허용", "앱을 사용하는 동안 허용"])("%s한 뒤 포포가 화면 밖이면 먼저 내 위치로 돌아오고, 보이면 끈다", async choice => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  const button = screen.getByLabelText("내 위치");
  fireEvent.click(button);
  fireEvent.click(await screen.findByText(choice));
  const first = await screen.findByLabelText("포포 · 내 위치");
  fireEvent(first.querySelector("[data-arriving]")!, new Event("webkitAnimationEnd", { bubbles: true }));
  const home = tiles(grid);
  for (let i = 0; i < 12; i++) fireEvent.keyDown(grid, { key: "ArrowLeft" });
  await waitFor(() => expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull());
  expect(button.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button);
  const here = await screen.findByLabelText("포포 · 내 위치");
  expect(tiles(grid)).toEqual(home);
  expect(here.querySelector("[data-arriving]")).toBeNull();
  expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledOnce();
  expect(navigator.geolocation.watchPosition).toHaveBeenCalledTimes(choice === "한 번 허용" ? 0 : 2);
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  router.dispose();
});

it("방향을 허용하지 않으면 한 번 더 눌렀을 때 바로 시트로 돌아간다", async () => {
  touchDevice({ requestPermission: vi.fn().mockResolvedValue("denied") });
  const router = await visit(paths.discover);
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("한 번 허용"));
  await screen.findByLabelText("포포 · 내 위치");
  await act(async () => { fireEvent.click(screen.getByLabelText("내 위치")); });
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(screen.getByLabelText("내 위치").getAttribute("aria-pressed")).toBe("false");
  router.dispose();
});

it("방향을 읽지 못하거나 화면을 떠나면 센서를 놓고, 다른 탭에 다녀와도 허용을 다시 묻지 않는다", async () => {
  touchDevice({});
  const remove = vi.spyOn(window, "removeEventListener");
  const released = () => remove.mock.calls.filter(([type]) => type.startsWith("deviceorientation")).length;
  const router = await visit(paths.discover);
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("한 번 허용"));
  await screen.findByLabelText("포포 · 내 위치");
  const button = screen.getByLabelText("내 위치");
  fireEvent.click(button);
  expect(button.hasAttribute("data-looking")).toBe(true);
  await waitFor(() => expect(released()).toBe(1), { timeout: 4000 });
  // 방향을 못 읽으면 위치만 보여 주는 단계로 돌아가고, 다음에 누르면 끈다.
  expect(button.hasAttribute("data-looking")).toBe(false);
  expect(screen.getByLabelText("포포 · 내 위치")).toBeTruthy();
  fireEvent.click(button);
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  await act(() => router.navigate(paths.guides));
  await act(() => router.navigate(paths.discover));
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(screen.queryByText("한 번 허용")).toBeNull();
  await screen.findByLabelText("포포 · 내 위치");
  fireEvent.click(screen.getByLabelText("내 위치"));
  await act(() => router.navigate(paths.guides));
  expect(released()).toBe(2);
  router.dispose();
});

it("한 번 확인한 위치는 다른 화면에 다녀오면 지우고 다시 요청하지 않는다", async () => {
  const router = await visit(paths.discover);
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("한 번 허용"));
  await screen.findByLabelText("포포 · 내 위치");
  await act(() => router.navigate(paths.placeList));
  await act(() => router.navigate(-1));
  await screen.findByLabelText("지도 영역");
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalledOnce();
  router.dispose();
});

it("목멱산방 사진이 늦어도 빈 이미지나 태그가 씌워진 화살표를 표시하지 않는다", async () => {
  const photos = await import("../src/features/places/data/photos");
  let finish!: (photo: Blob) => void;
  const pending = new Promise<Blob>(resolve => { finish = resolve; });
  const request = vi.spyOn(photos, "getPlacePhoto").mockReturnValue(pending);
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = () => "blob:mokmyeok";
    static revokeObjectURL = vi.fn();
  });
  const router = await visit(paths.discover);
  try {
    const map = within(screen.getByLabelText("지도 영역"));
    fireEvent.focus(search("옛 성곽을 따라 걷는").getByRole("button", { name: /옛 성곽을 따라 걷는/ }));
    expect(request).not.toHaveBeenCalled();
    const result = search("목멱산방").getByRole("button", { name: /목멱산방/ });
    fireEvent.focus(result);
    expect(request).toHaveBeenCalledWith("mokmyeok");
    await act(() => router.navigate(paths.discover, { state: { focus: "mokmyeok", area: "namsan" } }));
    const card = within(await screen.findByLabelText("장소 요약"));
    const gallery = card.getByLabelText("장소 이미지");
    const arrow = card.getByRole("button", { name: "목멱산방" }).querySelector('[data-icon="chevron-right"]');
    expect(map.getByLabelText("목멱산방").style.left).toBe("215px");
    expect(arrow).toBeTruthy();
    expect(card.queryByText("맛집")).toBeNull();
    expect(gallery.querySelector("img:not([src])")).toBeNull();
    expect(gallery.querySelector(".sm-photo-pending")).toBeTruthy();
    await act(async () => finish(new Blob(["photo"], { type: "image/webp" })));
    expect(card.getByAltText("목멱산방 사진").getAttribute("src")).toBe("blob:mokmyeok");
    expect(gallery.querySelector(".sm-photo-pending")).toBeNull();
  } finally {
    request.mockRestore();
    router.dispose();
  }
});

it("핀 카드에서 그룹을 만들고 이동한 뒤 저장한 곳을 그룹별로 확인하고 취소한다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const box = (name: RegExp) => screen.getByRole<HTMLInputElement>("checkbox", { name });
  const picker = () => within(screen.getByRole("dialog", { name: "어디에 저장할까냥?" }));
  fireEvent.click(button("N서울타워"));
  const card = within(await screen.findByLabelText("장소 요약"));
  expect(card.getByText("10:00에 열어요")).toBeTruthy();
  fireEvent.click(card.getByText("저장"));
  // 하나도 고르지 않으면 저장할 수 없다.
  expect(picker().getByRole<HTMLButtonElement>("button", { name: "저장" }).disabled).toBe(true);
  fireEvent.click(button("새 그룹 추가"));
  const shapes = within(screen.getByLabelText("찜 모양"));
  expect(shapes.getAllByRole("button")).toHaveLength(5);
  expect((button("완료") as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("그룹 이름"), { target: { value: "맛집" } });
  expect(screen.getByRole("alert").textContent).toContain("같은 이름");
  fireEvent.change(screen.getByLabelText("그룹 이름"), { target: { value: "야경" } });
  fireEvent.change(screen.getByLabelText("메모"), { target: { value: "저녁에 가기" } });
  fireEvent.click(shapes.getByRole("button", { name: "하트" }));
  fireEvent.click(button("완료"));
  // 새 그룹은 체크된 채 목록에 들어오고, 저장을 눌러야 장소가 저장된다.
  expect(box(/야경 0곳/).checked).toBe(true);
  expect(JSON.parse(localStorage.getItem(key)!).saved).toEqual([]);
  fireEvent.click(picker().getByRole("button", { name: "저장" }));
  const stored = JSON.parse(localStorage.getItem(key)!);
  expect(stored.saveGroups[0]).toMatchObject({ name: "야경", memo: "저녁에 가기", shape: "heart" });
  expect(stored.savedIn.tower).toBe(stored.saveGroups[0].id);
  const pin = within(screen.getByLabelText("지도 영역")).getByLabelText("N서울타워");
  const { mapIcon } = await import("../src/features/discover/ui/mapArt");
  expect(mapIcon("heart")).toMatch(/^data:image\/svg/);
  expect(card.getByText("저장됨").querySelector("i")?.style.maskImage).toContain(mapIcon("heart"));
  expect(pin.querySelector(".sm-dot .sm-saved-shape")).toBeTruthy();
  expect(pin.querySelector("img")).toBeNull();
  expect(pin.querySelector(".sm-saved-badge")).toBeNull();
  fireEvent.click(button("그룹 바꾸기"));
  fireEvent.click(box(/맛집 0곳/));
  fireEvent.click(picker().getByRole("button", { name: "저장" }));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ saved: ["tower"], savedIn: { tower: "food" }, savedAlso: { tower: [stored.saveGroups[0].id] } });
  expect(screen.getByText("2개 그룹에 찜했다냥!")).toBeTruthy();
  fireEvent.click(button("닫기"));
  await waitFor(() => expect(pin.querySelector<HTMLElement>(".sm-dot .sm-saved-shape")?.style.maskImage).toContain(mapIcon("fish")));
  fireEvent.click(button("저장한 곳"));
  const groups = within(await screen.findByLabelText("저장 그룹"));
  fireEvent.click(groups.getByRole("button", { name: "야경 1곳 · 저녁에 가기" }));
  await screen.findByRole("heading", { name: "야경 1" });
  fireEvent.click(button("그룹 목록으로"));
  fireEvent.click(within(await screen.findByLabelText("저장 그룹")).getByText("맛집"));
  fireEvent.click(await screen.findByRole("button", { name: /N서울타워 가볼 만한 곳/ }));
  fireEvent.click(await screen.findByText("저장됨"));
  // 고른 그룹만 채운 그림이고, 모두 해제하면 저장이 취소된다.
  const art = (name: RegExp) => box(name).closest("label")!.querySelector("img")!.getAttribute("src");
  expect(box(/맛집 1곳/).checked).toBe(true);
  expect(art(/맛집 1곳/)).toBe(mapIcon("fish"));
  expect(art(/쉬어 갈 곳 0곳/)).not.toBe(mapIcon("cat"));
  fireEvent.click(box(/맛집 1곳/));
  fireEvent.click(box(/야경 1곳/));
  fireEvent.click(picker().getByRole("button", { name: "저장 취소" }));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ saved: [], savedIn: {} });
  router.dispose();
});

it("저장 그룹의 이름과 모양을 고치고, 지우면 그 그룹에만 있던 곳의 저장만 취소한다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded: true, saved: ["tower", "market", "forest"],
    savedIn: { tower: "food", market: "food", forest: "wish" }, savedAlso: { tower: ["rest"] } }));
  const router = await visit(paths.discover, { filter: "저장한 곳", mapArea: "seoul" });
  const stored = () => JSON.parse(localStorage.getItem(key)!);
  const menu = (name: string) => fireEvent.click(screen.getByRole("button", { name: name + " 그룹 메뉴" }));
  const press = (name: string) => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name }));
  menu("맛집");
  press("수정");
  fireEvent.change(screen.getByLabelText("그룹 이름"), { target: { value: "먹킷" } });
  press("하트");
  press("완료");
  expect(stored().saveGroups).toEqual([{ id: "food", name: "먹킷", memo: "", shape: "heart" }]);
  expect(screen.getByRole("button", { name: "먹킷 2곳" })).toBeTruthy();
  menu("먹킷");
  press("삭제");
  expect(screen.getByText("이 그룹에만 저장한 1곳은 저장도 취소돼요.")).toBeTruthy();
  expect(stored().saved).toHaveLength(3);
  press("삭제");
  expect(stored()).toMatchObject({ saved: ["tower", "forest"], savedIn: { tower: "rest", forest: "wish" }, saveGroups: [], removedGroups: ["food"] });
  expect(screen.queryByRole("button", { name: "먹킷 그룹 메뉴" })).toBeNull();
  router.dispose();
});

it("가고 싶은 곳도 지울 수 있고, 그룹 정보가 없는 저장도 남은 첫 그룹을 따른다", async () => {
  // market은 그룹 정보가 없는 예전 저장이고, forest는 이미 사라진 그룹에 있다.
  localStorage.setItem(key, JSON.stringify({ onboarded: true, saved: ["tower", "market", "forest", "hanok"],
    savedIn: { tower: "wish", forest: "gone", hanok: "food" }, savedAlso: { tower: ["food"] } }));
  const router = await visit(paths.discover, { filter: "저장한 곳", mapArea: "seoul" });
  const stored = () => JSON.parse(localStorage.getItem(key)!);
  const press = (name: string) => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name }));
  const remove = (name: string) => {
    fireEvent.click(screen.getByRole("button", { name: name + " 그룹 메뉴" }));
    press("삭제");
  };
  remove("가고 싶은 곳");
  expect(screen.getByText("이 그룹에만 저장한 2곳은 저장도 취소돼요.")).toBeTruthy();
  press("삭제");
  expect(stored()).toMatchObject({ saved: ["tower", "hanok"], savedIn: { tower: "food", hanok: "food" }, removedGroups: ["wish"] });
  expect(screen.queryByRole("button", { name: "가고 싶은 곳 그룹 메뉴" })).toBeNull();
  // 그룹을 모두 지워도 화면이 깨지지 않고, 새 그룹을 만들어 다시 저장할 수 있다.
  remove("쉬어 갈 곳");
  expect(screen.getByText("저장이 취소되는 장소는 없어요.")).toBeTruthy();
  press("삭제");
  remove("맛집");
  press("삭제");
  expect(stored().saved).toEqual([]);
  expect(screen.getByText("아직 저장한 곳이 없어요")).toBeTruthy();
  router.dispose();
  cleanup();
  const detail = await visit(href.placeDetail("tower"));
  fireEvent.click(await screen.findByRole("button", { name: "저장하기" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.queryByRole("checkbox")).toBeNull();
  expect(dialog.getByRole<HTMLButtonElement>("button", { name: "저장" }).disabled).toBe(true);
  fireEvent.click(dialog.getByRole("button", { name: "새 그룹 추가" }));
  fireEvent.change(screen.getByLabelText("그룹 이름"), { target: { value: "야경" } });
  press("완료");
  press("저장");
  expect(stored().saved).toEqual(["tower"]);
  expect(await screen.findByRole("button", { name: "저장 그룹 변경" })).toBeTruthy();
  detail.dispose();
});

it("지도에서 연 상세를 맨 위에서 아래로 내리면 같은 장소의 요약으로 돌아간다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  fireEvent.click(screen.getByLabelText("N서울타워"));
  fireEvent.click(within(await screen.findByLabelText("장소 요약")).getByRole("button", { name: "N서울타워" }));
  const tip = await screen.findByText("포포의 팁");
  const sheet = tip.closest<HTMLElement>("[data-place-detail]")!.querySelector<HTMLElement>(":scope > div:has(.tv-handle)")!;
  sheet.setPointerCapture = vi.fn();
  const pull = (pointerType: string) => {
    const init = { button: 0, isPrimary: true, pointerId: 21, clientX: 145, pointerType };
    fireEvent.pointerDown(tip, { ...init, clientY: 300 });
    fireEvent.pointerMove(tip, { ...init, clientY: 380 });
    fireEvent.pointerUp(tip, { ...init, clientY: 380 });
  };
  pull("mouse");
  const body = tip.closest<HTMLElement>(".tv-handle + div")!;
  body.scrollTop = 40;
  pull("touch");
  // 글자를 고르거나 내용을 올려 읽는 동안에는 닫히지 않는다.
  expect(router.state.location.pathname).toBe("/places/tower/detail");
  body.scrollTop = 0;
  pull("touch");
  const summary = await screen.findByLabelText("장소 요약");
  expect(summary.textContent).toContain("N서울타워");
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("요약을 위로 밀면 상세가 바로 열리고 뒤로 가면 같은 핀의 요약으로 돌아간다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const drag = (element: HTMLElement, from: number, to: number) => {
    element.closest<HTMLElement>("[data-sheet-grip]")!.setPointerCapture = vi.fn();
    const init = { button: 0, isPrimary: true, pointerId: 12, clientX: 145 };
    fireEvent.pointerDown(element, { ...init, clientY: from });
    fireEvent.pointerMove(element, { ...init, clientY: to });
    fireEvent.pointerUp(element, { ...init, clientY: to });
  };
  fireEvent.click(screen.getByLabelText("N서울타워"));
  drag(await screen.findByText("10:00에 열어요"), 670, 450);
  await screen.findByText("포포의 팁");
  expect(router.state.location.pathname).toBe("/places/tower/detail");
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  const summary = await screen.findByLabelText("장소 요약");
  expect(summary.textContent).toContain("N서울타워");
  fireEvent.click(within(summary).getByLabelText("닫기"));
  await screen.findByText("이런 곳 어때요?");
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("확대한 지도에서 장소 카드를 닫아도 보던 위치와 배율을 유지한다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const start = document.querySelector("[data-zoom]")?.getAttribute("data-zoom");
  fireEvent.click(screen.getByLabelText("N서울타워"));
  const summary = await screen.findByLabelText("장소 요약");
  const map = screen.getByLabelText("지도 영역");
  for (let i = 0; i < 2; i++) fireEvent.keyDown(map, { key: "+" });
  const spot = () => {
    const { left, top } = screen.getByLabelText("N서울타워").style;
    return { left, top, zoom: document.querySelector("[data-zoom]")?.getAttribute("data-zoom") };
  };
  const before = spot();
  expect(Number(before.zoom)).toBeGreaterThan(Number(start));
  fireEvent.click(within(summary).getByLabelText("닫기"));
  await screen.findByText("이런 곳 어때요?");
  expect(spot()).toEqual(before);
  expect(router.state.location.state?.focus).toBeUndefined();
  router.dispose();
});

it("기기 위치를 따라가다가 지도를 옮기면 추적을 해제하고 좌표를 남기지 않는다", async () => {
  const router = await visit(paths.discover);
  const watch = vi.mocked(navigator.geolocation.watchPosition);
  const clear = vi.mocked(navigator.geolocation.clearWatch);
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(watch).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByText("앱을 사용하는 동안 허용"));
  await screen.findByLabelText("포포 · 내 위치");
  expect(watch).toHaveBeenCalledOnce();
  const move = watch.mock.calls[0][0];
  const sample = { coords: { latitude: 37.540123, longitude: 126.981121, accuracy: 13 } } as GeolocationPosition;
  act(() => move(sample));
  expect(screen.getByText(/약 13m/)).toBeTruthy();
  expect(clear).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByLabelText("지도 영역"), { key: "ArrowLeft" });
  expect(clear).toHaveBeenCalledWith(42);
  expect(screen.queryByText("같이 걷자냥!")).toBeNull();
  expect(JSON.stringify([localStorage, router.state.location])).not.toMatch(/37\.540123|126\.981121/);
  // 지도를 옮겨도 켜진 채로 남고, 껐다가 다시 켜면 묻지 않고 따라간다.
  const button = screen.getByLabelText("내 위치");
  expect(button.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button);
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  fireEvent.click(button);
  await screen.findByLabelText("포포 · 내 위치");
  expect(watch).toHaveBeenCalledTimes(2);
  expect(screen.queryByText("한 번 허용")).toBeNull();
  router.dispose();
});

it("열린 숨은 명소는 선택과 저장 후에도 네모 하나만 남고 요약에는 분류를 표시하지 않는다", async () => {
  localStorage.setItem(key, JSON.stringify({
    onboarded: true, best: { "1-1": 3, "1-2": 3 }, saved: ["jamdubong"],
  }));
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const map = within(screen.getByLabelText("지도 영역"));
  expect(map.getByLabelText("N서울타워")).toBeTruthy();
  const square = await map.findByLabelText("잠두봉 포토아일랜드");
  expect(square.querySelectorAll(".sm-secret")).toHaveLength(1);
  expect(square.hasAttribute("aria-haspopup")).toBe(false);
  fireEvent.click(square);
  expect(screen.queryByRole("dialog")).toBeNull();
  await screen.findByLabelText("장소 요약");
  expect(map.getByLabelText("잠두봉 포토아일랜드").querySelectorAll(".sm-secret")).toHaveLength(1);
  expect(map.getByLabelText("잠두봉 포토아일랜드").querySelector(".sm-dot")).toBeNull();
  fireEvent.click(screen.getByLabelText("닫기"));
  await screen.findByLabelText("추천 장소");
  for (const [name, category] of [
    ["일미집", "맛집"], ["다산성곽길", "산책로"], ["잠두봉 포토아일랜드", "가볼 만한 곳"], ["남산케이블카", "가볼 만한 곳"],
  ]) {
    const { id } = places.find(p => p.name === name)!;
    await act(() => router.navigate(paths.discover, { state: { focus: id, area: "namsan" } }));
    const pin = await map.findByLabelText(name);
    const card = within(await screen.findByLabelText("장소 요약"));
    const title = card.getByRole("button", { name });
    expect(title.nextElementSibling).toBeNull();
    expect(card.queryByText(category)).toBeNull();
    expect(card.queryByText("숨은 명소")).toBeNull();
    expect(card.queryByRole("img", { name: name + " 원화" })).toBeNull();
    expect(pin.querySelectorAll(".sm-dot, .sm-secret")).toHaveLength(1);
    expect(!!pin.querySelector(".sm-dot")).toBe(name === "남산케이블카");
    if (name === "잠두봉 포토아일랜드") {
      expect(pin.querySelector(".sm-saved-badge")).toBeNull();
    }
    fireEvent.click(screen.getByLabelText("닫기"));
    await screen.findByLabelText("추천 장소");
    if (name === "잠두봉 포토아일랜드") {
      expect(map.getByLabelText(name).querySelector(".sm-saved-badge")).toBeTruthy();
    }
  }
  await act(() => router.navigate(paths.discover, { state: { focus: "jamdubong", reveal: true } }));
  expect(within(screen.getByLabelText("새로 열린 명소")).queryByText("가볼 만한 곳")).toBeNull();
  expect(map.getByLabelText("잠두봉 포토아일랜드").getAttribute("data-reveal")).toBe("true");
  router.dispose();
});

it("첫 선택 때 지도 핀과 버튼은 모두 앱에 포함된 리소스로 그린다", async () => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const map = screen.getByLabelText("서울 발견 지도");
  const pin = within(map).getByLabelText("N서울타워");
  const expectInlineCategories = () => {
    const glyphs = map.querySelectorAll<HTMLElement>(".sm-category-icon");
    expect(glyphs.length).toBeGreaterThan(1);
    for (const glyph of glyphs) expect(glyph.style.maskImage).toContain("data:image/svg+xml");
    return glyphs.length;
  };
  expectInlineCategories();
  fireEvent.click(pin);
  const card = await screen.findByLabelText("장소 요약");
  expect(pin.querySelector("img")).toBeNull();
  const save = within(card).getByRole("button", { name: /저장/ }).querySelector("i");
  expect(save?.style.maskImage).toContain("data:image/svg+xml");
  const icons = map.querySelectorAll(".sm-pin img, .sm-card footer img");
  expect(icons.length + 1 + expectInlineCategories()).toBeGreaterThanOrEqual(map.querySelectorAll(".sm-pin").length + 2);
  for (const img of icons) expect(img.getAttribute("src")).toMatch(/^data:image\//);
  expect(card.querySelector<HTMLElement>(".sm-close .line-icon")?.style.maskImage).toContain("data:image/svg+xml");
  router.dispose();
});

it("클리프 서울의 요약과 확장 갤러리는 실사만 표시하고 드래그·휠·탭을 처리한다", async () => {
  localStorage.setItem(key, JSON.stringify({ onboarded: true, best: { "1-1": 1, "1-2": 1, "1-3": 1, "5-1": 1 } }));
  const photos = await import("../src/features/places/data/photos");
  const gallery = await import("../src/features/places/data/galleryImages");
  const hero = vi.spyOn(photos, "getPlacePhoto").mockResolvedValue(new Blob(["hero"], { type: "image/webp" }));
  const galleryFiles = ["cliff/cafe.webp", "cliff/skyline.webp"];
  const photoList = vi.spyOn(gallery, "galleryPaths").mockResolvedValue(galleryFiles);
  const preload = vi.spyOn(gallery, "prepareGallery").mockResolvedValue(undefined);
  const extraPhotos = vi.spyOn(photos, "galleryPhoto").mockResolvedValue(new Blob(["gallery"], { type: "image/webp" }));
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = () => "blob:cliff";
    static revokeObjectURL = vi.fn();
  });
  const router = await visit(paths.discover);
  try {
    const result = search("클리프 서울").getByRole("button", { name: /^클리프 서울/ });
    fireEvent.pointerDown(result, { pointerType: "touch", button: 0 });
    expect(preload).toHaveBeenCalledWith("cliff");
    expect(extraPhotos).not.toHaveBeenCalled();
    fireEvent.click(result);
    await screen.findByText("포포의 팁");
    await act(() => router.navigate(href.place("cliff")));
    for (const label of ["장소 요약"]) {
      const sheet = await screen.findByLabelText(label);
      const strip = within(sheet).getByLabelText("장소 이미지");
      await within(strip).findByAltText("클리프 서울 사진");
      await within(strip).findByAltText("클리프 서울 사진 3");
      expect(extraPhotos.mock.calls.slice(-2).map(([path]) => path)).toEqual(galleryFiles);
      expect(within(strip).getAllByRole("img").map(image => image.dataset.imageKind))
        .toEqual(["photo", "photo", "photo"]);

      const target = strip.lastElementChild!;
      Object.defineProperties(strip, {
        scrollWidth: { value: 406 }, clientWidth: { value: 382 }, offsetWidth: { value: 382 },
      });
      sheet.setPointerCapture = vi.fn();
      const start = { pointerId: 1, pointerType: "mouse", button: 0, clientX: 230, clientY: 120, isPrimary: true };
      fireEvent.pointerDown(target, start);
      expect(sheet.setPointerCapture).not.toHaveBeenCalled();
      fireEvent.pointerMove(strip, { ...start, clientX: 206 });
      fireEvent.pointerUp(strip, { ...start, clientX: 206 });
      expect(strip.scrollLeft).toBe(24);
      fireEvent.wheel(strip, { deltaY: -20 });
      expect(strip.scrollLeft).toBe(4);
      fireEvent.pointerDown(target, { ...start, pointerType: "touch" });
      fireEvent.pointerUp(target, { ...start, pointerType: "touch", clientY: 40 });
      await screen.findByText("포포의 팁");
      expect(router.state.location.pathname).toBe("/places/cliff/detail");
    }
  } finally {
    hero.mockRestore();
    photoList.mockRestore();
    preload.mockRestore();
    extraPhotos.mockRestore();
    router.dispose();
  }
});

it("강남에서 위치 확인을 거절하면 남산타워를 표시하고 계속 탐색할 수 있다", async () => {
  vi.mocked(navigator.geolocation.getCurrentPosition).mockImplementationOnce((_, fail) => {
    fail?.({ code: 1 } as GeolocationPositionError);
  });
  const router = await visit(paths.discover, { mapArea: "gangnam", area: "gangnam" });
  const grid = screen.getByLabelText("지도 영역");
  expect(screen.getByRole("link", { name: "강남 코스 보기" })).toBeTruthy();
  expect(within(grid).queryByLabelText("서울숲")).toBeNull();
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("앱을 사용하는 동안 허용"));
  await screen.findByText("위치가 꺼져 있어요");
  fireEvent.click(screen.getByRole("button", { name: "지도에서 직접 보기" }));
  expect(tiles(grid)).toEqual(visibleTiles(project(publicPoints.get("tower")!, 15)).map(tile => tile.id));
  expect(within(grid).getByLabelText("N서울타워").style.left).toBe("215px");
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(navigator.geolocation.watchPosition).not.toHaveBeenCalled();
  router.dispose();
});

it("위치 추적 종료와 동네 선택 후에는 늦은 GPS 응답이 지도를 되돌리지 않는다", async () => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  const initial = visibleTiles(project(publicPoints.get("tower")!, 15)).map(tile => tile.id);
  const watch = vi.mocked(navigator.geolocation.watchPosition);
  async function start() {
    fireEvent.click(screen.getByLabelText("내 위치"));
    fireEvent.click(await screen.findByText("앱을 사용하는 동안 허용"));
    await screen.findByLabelText("포포 · 내 위치");
  }
  await start();
  // 지도에는 포포만 두고 추적 딱지와 말풍선은 띄우지 않는다.
  expect(screen.queryByText("추적 중")).toBeNull();
  expect(screen.queryByText("같이 걷자냥!")).toBeNull();
  act(() => watch.mock.calls[0][1]?.({ code: 2 } as GeolocationPositionError));
  expect(tiles(grid)).toEqual(initial);
  expect(screen.getByRole("alert").textContent).toContain("N서울타워");
  await start();
  fireEvent.click(search("성수").getByRole("button", { name: "성수 동네 보기" }));
  await waitFor(() => expect(router.state.location.state.area).toBe("seongsu"));
  const district = tiles(grid);
  expect(district).not.toEqual(initial);
  act(() => watch.mock.calls[1][0]({ coords: { latitude: 37.55, longitude: 127, accuracy: 12 } } as GeolocationPosition));
  expect(screen.queryByLabelText("포포 · 내 위치")).toBeNull();
  expect(tiles(grid)).toEqual(district);
  expect(navigator.geolocation.clearWatch).toHaveBeenCalledTimes(2);
  router.dispose();
});

it.each([[375, 551], [390, 728], [430, 816]])("%ipx 화면에서 터치 이동과 핀 선택, 뒤로 가기로 지도 위치를 유지한다", async (width, height) => {
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const grid = screen.getByLabelText("지도 영역");
  Object.defineProperties(grid, {
    clientWidth: { value: width },
    clientHeight: { value: height },
  });
  fireEvent(window, new Event("resize"));
  grid.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
  const pin = () => within(grid).getByLabelText("N서울타워");
  const before = { left: parseFloat(pin().style.left), top: parseFloat(pin().style.top) };
  const down = { pointerId: 1, pointerType:"touch", button: 0, clientX:width/2, clientY:height/2 };
  const moved = { ...down, clientX:down.clientX + width/10, clientY:down.clientY - height/10 };
  const camera = mapCamera(Number(tiles(grid)[0].split("/")[0]), { width, height });
  const point = camera.ground({ x: before.left - width / 2, y: before.top - height / 2 });
  const drag = camera.ground({ x: width / 10, y: -height / 10 });
  const expected = camera.screen(point.x + drag.x, point.y + drag.y);
  fireEvent.pointerDown(grid, down);
  fireEvent.pointerMove(grid, moved);
  fireEvent.pointerUp(grid, moved);
  expect(parseFloat(pin().style.left)).toBeCloseTo(expected.left);
  expect(parseFloat(pin().style.top)).toBeCloseTo(expected.top);
  fireEvent.click(pin());
  await screen.findByLabelText("장소 요약");
  expect(pin().style.left).toBe(`${width / 2}px`);
  await act(() => router.navigate(-1));
  expect(parseFloat(pin().style.left)).toBeCloseTo(expected.left);
  expect(parseFloat(pin().style.top)).toBeCloseTo(expected.top);
  router.dispose();
});

it("게스트는 1-1 첫 성공 전후 같은 위치에서 잠두봉의 실루엣과 원화를 본다", async () => {
  vi.mocked(fetchMapPoints).mockResolvedValueOnce(publicPoints).mockResolvedValueOnce(publicPoints);
  localStorage.setItem(key, JSON.stringify({ onboarded: true }));
  const router = await visit(paths.discover, { mapArea: "namsan" });
  const map = within(screen.getByLabelText("지도 영역"));
  const lockedArt = placeArtSrc("/v8/pixels/jamdubong-locked.webp");
  const silhouette = map.getAllByRole<HTMLButtonElement>("button", { name: "숨은 명소 · 잠김" })
    .find(pin => pin.querySelector(".sm-secret img")?.getAttribute("src") === lockedArt)!;
  expect(silhouette).toBeTruthy();
  const { left, top } = screenPoint(districtView("namsan", publicPoints), hiddenPreviewPoints.get("jamdubong")!);
  expect(parseFloat(silhouette.style.left)).toBeCloseTo(left);
  expect(parseFloat(silhouette.style.top)).toBeCloseTo(top);
  expect(map.queryByLabelText("잠두봉 포토아일랜드")).toBeNull();
  fireEvent.click(silhouette);
  function cycle(panel: HTMLElement) {
    const grip = within(panel).getByRole("button", { name: /^숨은 명소/ });
    expect(panel.dataset.step).toBe("1");
    for (const step of ["2", "0", "1"]) {
      fireEvent.click(grip);
      expect(panel.dataset.step).toBe(step);
      expect(grip.getAttribute("aria-expanded")).toBe(String(step !== "0"));
      expect(router.state.location.pathname).toBe(paths.discover);
    }
  }
  expect(silhouette.getAttribute("aria-haspopup")).toBe("dialog");
  expect(silhouette.getAttribute("aria-description")).toBeNull();
  expect(screen.queryByRole("dialog", { name: "숨은 명소" })).toBeNull();
  const lockedPanel = await screen.findByRole("dialog", { name: "잠긴 장소 요약" });
  expect(within(lockedPanel).queryByText("잠두봉 포토아일랜드")).toBeNull();
  cycle(lockedPanel);
  const summary = within(lockedPanel);
  expect(summary.getByRole("heading", { name: /나무 사이로 펼쳐지는 서울/ })).toBeTruthy();
  expect(summary.getByText(/별 1개를 받으면 열려요/)).toBeTruthy();
  expect(summary.getByRole("link", { name: "게임으로 열기" }).getAttribute("href")).toBe(href.tutorial("1-1"));
  expect(router.state.location.pathname).toBe(paths.discover);
  await act(() => router.navigate(paths.discover, { state: { mapArea: "namsan" } }));
  const { finish } = await import("../src/features/progress");
  const { games } = await import("../src/features/games");
  act(() => { finish(games[0], "guest-namsan", { stars: 1, score: 480, unit: "m" }); });
  const square = within(screen.getByLabelText("지도 영역")).getByRole("button", { name: "잠두봉 포토아일랜드" });
  expect(square.style.left).toBe(silhouette.style.left);
  expect(square.style.top).toBe(silhouette.style.top);
  expect(square.querySelector(".sm-secret img")?.getAttribute("src")).toBe(placeArtSrc("/v8/pixels/jamdubong.webp"));
  expect(screen.queryByLabelText("열린 숨은 명소 · 지도 위치 미표시")).toBeNull();
  expect(screen.queryByLabelText("일미집")).toBeNull();
  fireEvent.click(square);
  expect(screen.queryByRole("dialog")).toBeNull();
  const openPanel = await screen.findByLabelText("장소 요약");
  cycle(openPanel);
  expect(within(openPanel).getByText("잠두봉 포토아일랜드")).toBeTruthy();
  router.dispose();
});

it("정확한 좌표가 없는 검색 결과에는 다른 장소의 핀을 빌리지 않는다", async () => {
  const router = await visit(paths.discover);
  fireEvent.click(search("난지 잔디광장").getByRole("button", { name: /난지 잔디광장/ }));
  fireEvent.click(await screen.findByRole("link", { name: "지도에서 보기" }));
  await screen.findByText("표시할 수 있는 위치 정보가 없어요");
  expect(within(screen.getByLabelText("지도 영역")).queryByLabelText("난지 잔디광장")).toBeNull();
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("필터 줄에서 숨은 명소와 저장한 곳을 켜고 끈다", async () => {
  const router = await visit(paths.discover, { mapArea: "seoul" });
  const filters = within(screen.getByLabelText("장소 필터"));
  for (const name of ["숨은 명소", "저장한 곳"]) {
    fireEvent.click(filters.getByRole("button", { name }));
    await filters.findByRole("button", { name, pressed: true });
    expect(router.state.location.state.filter).toBe(name);
    fireEvent.click(filters.getByRole("button", { name }));
    await filters.findByRole("button", { name, pressed: false });
    expect(router.state.location.state.filter).toBe("전체");
  }
  router.dispose();
});
