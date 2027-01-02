// @vitest-environment jsdom
import "./explorationSession";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { areas, byId, places, title } from "../src/features/places";
import { href, paths } from "../src/shared/navigation/paths";

vi.mock(import("../src/features/discover/model/mapDesign"), async original => ({
  ...await original(),
  drawMapTile: vi.fn(() => new Promise<void>(() => {})),
}));

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => vi.stubGlobal("matchMedia", () => ({ matches: true })));
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

function open(pathname: string, state?: object) {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname, state }] });
  render(<RouterProvider router={router} />);
  return router;
}
const map = () => within(screen.getByLabelText("지도 영역"));

it.each(["tower", "market", "coex", "forest", "euljiro-01"])("예전에 공유한 %s 지도 주소 두 가지는 발견 지도에서 같은 장소를 연다", async id => {
  const place = byId(id)!;
  for (const url of [`/discover/map/${id}`, `/discover/places/${id}/map`]) {
    const router = open(url);
    expect(await screen.findByLabelText("장소 요약")).toBeTruthy();
    expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state: { focus: id, mapArea: place.area } });
    const pin = map().getByRole("button", { name: place.name });
    expect(pin.getAttribute("aria-pressed")).toBe("true");
    expect(parseFloat(pin.style.left)).toBeCloseTo(215);
    expect(screen.getByRole("link", { name: "길찾기" }).getAttribute("href")).toBe(place.mapUrl);
    expect(screen.getByRole("link", { name: "발견", current: "page" })).toBeTruthy();
    router.dispose();
    cleanup();
  }
});

it("예전 서울 지도와 동네 지도 주소는 발견 지도의 같은 지역을 연다", async () => {
  const seoul = open("/discover/map");
  expect(await screen.findByLabelText("서울 발견 지도")).toBeTruthy();
  expect(seoul.state.location.pathname).toBe(paths.discover);
  seoul.dispose();
  cleanup();
  for (const area of areas) {
    const router = open(`/discover/districts/${area}/map`);
    expect(await screen.findByText(title(area) + " 코스 보기")).toBeTruthy();
    expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { mapArea: area } });
    router.dispose();
    cleanup();
  }
});

it.each(["/discover/map/unknown", "/discover/places/unknown/map", "/discover/districts/unknown/map", href.districtPlaces("unknown")])(
  "잘못된 주소 %s 에서 다른 동네로 넘어가지 않는다", url => {
    const router = open(url, { area: "namsan", focus: "tower" });
    expect(screen.getByRole("link", { name: "서울 지도로" }).getAttribute("href")).toBe(paths.discover);
    expect(screen.queryByText("N서울타워")).toBeNull();
    router.dispose();
  },
);

it("잠긴 장소의 예전 지도 주소로 들어가도 이름과 길찾기를 공개하지 않는다", async () => {
  const router = open("/discover/map/ilmi");
  expect(await screen.findByLabelText("잠긴 장소 요약")).toBeTruthy();
  expect(screen.queryByText("일미집")).toBeNull();
  expect(screen.queryByText("길찾기")).toBeNull();
  router.dispose();
});

it.each(areas)("%s 목록에서 발견 지도와 목록을 왕복할 때 동네와 필터를 유지한다", async area => {
  const router = open(href.districtPlaces(area));
  fireEvent.click(screen.getByRole("link", { name: "맛집" }));
  await screen.findByRole("link", { name: "맛집", current: true });
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  await screen.findByRole("button", { name: "맛집", pressed: true });
  expect(router.state.location).toMatchObject({ pathname: paths.discover, search: "", state: { filter: "먹거리", mapArea: area } });
  const food = new Set(places.filter(p => p.area === area && p.tags.includes("먹거리")).map(p => p.name));
  expect(map().getAllByRole("button").some(pin => food.has(pin.getAttribute("aria-label")!))).toBe(true);
  await act(() => router.navigate(-1));
  await screen.findByText(title(area) + " 장소 목록");
  expect(screen.getByRole("link", { name: "맛집", current: true })).toBeTruthy();
  router.dispose();
});

it.each(["tower", "market", "mangwon-09", "coex", "seongsu-07", "euljiro-27"])(
  "%s 공유 주소와 상세의 지도에서 보기는 발견 지도에서 그 장소를 열고, 닫으면 해당 동네가 남는다", async id => {
    const place = byId(id)!;
    for (const url of [href.place(id), href.placeDetail(id)]) {
      const router = open(url);
      if (url === href.placeDetail(id)) fireEvent.click(await screen.findByRole("link", { name: "지도에서 보기" }));
      const card = within(await screen.findByLabelText("장소 요약"));
      expect(card.getByRole("button", { name: place.name })).toBeTruthy();
      expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { focus: id } });
      expect(map().getByRole("button", { name: place.name }).getAttribute("aria-pressed")).toBe("true");
      fireEvent.click(card.getByRole("button", { name: "닫기" }));
      expect(await screen.findByText(title(place.area) + " 코스 보기")).toBeTruthy();
      expect(router.state.location.pathname).toBe(paths.discover);
      router.dispose();
      cleanup();
    }
  },
);

it("상세 지도에서 다른 장소를 이어서 골라도 뒤로 한 번에 처음 화면으로 돌아간다", async () => {
  const router = open(paths.discover, { mapArea: "namsan", filter: "전체" });
  await screen.findByLabelText("지도 영역");
  await act(() => router.navigate(href.placeDetail("tower"), { state: { fromMapKey: router.state.location.key, filter: "전체" } }));
  const detailMap = (name: string) => screen.findByRole("group", { name: name + " · 지도 위치 정보" });
  const openPin = (group: HTMLElement) => within(group).getAllByRole("button", { pressed: false })
    .map(pin => ({ pin, place: places.find(p => !p.game && p.name === pin.getAttribute("aria-label"))! })).find(({ place }) => place)!;
  let name = "N서울타워";
  for (let i = 0; i < 2; i++) {
    const { pin, place } = openPin(await detailMap(name));
    fireEvent.click(pin);
    expect(await screen.findByRole("heading", { level: 1, name: place.name })).toBeTruthy();
    expect(router.state.location.pathname).toBe(href.placeDetail(place.id));
    // 처음 연 장소의 지도 구도를 다른 장소에 쓰지 않는다.
    expect(router.state.location.state.fromMapKey).toBeUndefined();
    name = place.name;
  }
  await act(() => router.navigate(-1));
  await screen.findByLabelText("지도 영역");
  expect(router.state.location).toMatchObject({ pathname: paths.discover, state: { mapArea: "namsan" } });
  router.dispose();
});

it("상세 지도에서 잠긴 명소를 고르면 여는 방법을 보여 주고 닫으면 상세로 돌아온다", async () => {
  const router = open(href.placeDetail("tower"));
  const group = await screen.findByRole("group", { name: "N서울타워 · 지도 위치 정보" });
  fireEvent.click(within(group).getAllByRole("button", { name: /잠김/ })[0]);
  const card = within(await screen.findByLabelText("잠긴 장소 요약"));
  expect(router.state.location.pathname).toBe(paths.discover);
  fireEvent.click(card.getByRole("button", { name: "닫기" }));
  expect(await screen.findByRole("heading", { level: 1, name: "N서울타워" })).toBeTruthy();
  expect(router.state.location.pathname).toBe(href.placeDetail("tower"));
  router.dispose();
});

it("목록에서 연 장소 카드는 닫으면 목록으로 돌아가고 다른 핀을 고르면 지도에 남는다", async () => {
  const router = open(href.districtPlaces("gangnam"), { filter: "전체" });
  const row = () => screen.findByText("코엑스");
  fireEvent.click(await row());
  fireEvent.click(within(await screen.findByLabelText("장소 요약")).getByRole("button", { name: "닫기" }));
  await row();
  expect(router.state.location.pathname).toBe(href.districtPlaces("gangnam"));
  fireEvent.click(await row());
  // 상세까지 보고 돌아와 닫아도 목록으로 돌아간다.
  fireEvent.click(within(await screen.findByLabelText("장소 요약")).getByRole("button", { name: "코엑스" }));
  await screen.findByText("포포의 팁");
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  fireEvent.click(within(await screen.findByLabelText("장소 요약")).getByRole("button", { name: "닫기" }));
  await row();
  expect(router.state.location.pathname).toBe(href.districtPlaces("gangnam"));
  // 다른 핀을 고르면 더는 목록에 묶이지 않는다.
  await act(() => router.navigate(href.districtPlaces("mangwon")));
  fireEvent.click(await screen.findByText("망원시장"));
  await screen.findByLabelText("장소 요약");
  expect(router.state.location.state.returns).toBe(true);
  // 여러 곳을 묶은 핀은 요약 대신 목록을 여므로 한 곳만 가리키는 핀을 고른다.
  const other = map().getAllByRole("button", { pressed: false }).find(pin => !pin.hasAttribute("aria-haspopup") && places.some(p => p.name === pin.getAttribute("aria-label")))!;
  fireEvent.click(other);
  await waitFor(() => expect(router.state.location.state.returns).toBeUndefined());
  fireEvent.click(within(screen.getByLabelText("장소 요약")).getByRole("button", { name: "닫기" }));
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("좌표가 없는 장소는 다른 곳의 핀을 빌리지 않고 위치가 없다고 알린다", async () => {
  const router = open(href.placeDetail("mangwon-22"));
  fireEvent.click(screen.getByRole("link", { name: "지도에서 보기" }));
  expect(await screen.findByText("표시할 수 있는 위치 정보가 없어요")).toBeTruthy();
  expect(map().queryByRole("button", { pressed: true })).toBeNull();
  router.dispose();
});
