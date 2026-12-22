// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { href, paths } from "../../shared/navigation/paths";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.resetModules();
});

it("서울 목록의 필터는 동네를 한 곳으로 제한하지 않고 지도에 돌아갈 때 유지된다", async () => {
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(
    [...placesRoutes, { path: paths.discover, element: <div>지도</div> }],
    {
      initialEntries: [{ pathname: paths.placeList, state: { area: "all" } }],
    },
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByText("망원시장")).toBeTruthy();
  expect(screen.queryByText("광장시장")).toBeNull();
  expect(screen.getByText("N서울타워")).toBeTruthy();
  expect(screen.getByText("훈훈호떡")).toBeTruthy();
  expect(screen.getByRole("link", { name: "카페/바" })).toBeTruthy();
  const container = screen.getByText("망원시장").closest(".tv-list-content")!;
  const action = screen.getByRole("link", { name: "지도에서 보기" });
  expect(container.contains(action)).toBe(false);
  expect(action.closest(".tv-list-actions")).toBeTruthy();
  expect(container.getAttribute("data-restore-scroll")).toBe("places");
  fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
  await screen.findByRole("link", { name: "먹거리", current: true });
  expect(screen.queryByText("N서울타워")).toBeNull();
  expect(screen.getByText("훈훈호떡")).toBeTruthy();
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByText("지도");
  expect(router.state.location).toMatchObject({ search: "", state: { area: "all", filter: "먹거리" } });
  router.dispose();
});

it("망원동에서 실제로 연 숨은 명소에만 이름과 열린 자물쇠를 표시한다", async () => {
  localStorage.setItem(
    "seoul404:local-v8:1",
    JSON.stringify({
      best: { "1-1": 1, "1-2": 1, "1-3": 1, "1-4": 1, "2-1": 1 },
      viewedChapters: [1],
    }),
  );
  const { District } = await import("./ui/District");
  const router = createMemoryRouter([{ path: "/", element: <District area="mangwon" /> }]);
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 25 / 29")).toBeTruthy();
  expect(screen.getByText("훈훈호떡").closest("a")?.getAttribute("href")).toBe("/places/hotteok");
  expect(screen.queryByText("서울함공원")).toBeNull();
  expect(
    screen.getByText("강변에 멈춘 커다란 배 안으로 들어가요").closest("a")?.getAttribute("href"),
  ).toBe("/places/night");
  expect(screen.getByText("망원동 게임하러 가기").getAttribute("href")).toBe(paths.gameList);
  router.dispose();
});

it("지도, 목록, 요약, 상세 및 저장은 초기 개방 수를 바꾸지 않는다", async () => {
  const key = "seoul404:local-v8:1";
  localStorage.setItem(key, JSON.stringify({ saved: ["tower"] }));
  const { placesRoutes } = await import("./routes");
  const { discoverRoutes } = await import("../discover/routes");
  const { places } = await import("./data/catalog");
  const router = createMemoryRouter([...placesRoutes, ...discoverRoutes], {
    initialEntries: [paths.discover],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText(`열린 곳 117 / ${places.length}`)).toBeTruthy();
  const { pinImage } = await import("../discover/data/map");
  const districtPin = () =>
    screen.getByLabelText("망원동 동네 보기").querySelector("img")?.getAttribute("src");
  expect(districtPin()).toBe(pinImage("telescope", true));
  expect(screen.getByLabelText("남산 동네 보기").querySelector("img")?.getAttribute("src")).toBe(
    pinImage("drone", true),
  );
  fireEvent.click(screen.getByLabelText("목록으로 보기"));
  await screen.findByText("장소 목록");
  expect(screen.getByText(`열린 곳 117 / ${places.length}`)).toBeTruthy();
  fireEvent.click(screen.getByText("망원시장"));
  fireEvent.click(await screen.findByText("저장하기"));
  fireEvent.click(screen.getByRole("link", { name: "망원시장 상세 보기" }));
  await screen.findByText("왜 좋은지");
  await act(() => router.navigate(href.place("market")));
  await act(() => router.navigate(paths.discover));
  expect(screen.getByText(`열린 곳 117 / ${places.length}`)).toBeTruthy();
  expect(districtPin()).toBe(pinImage("telescope", true));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ saved: ["tower", "market"] });
  expect(JSON.parse(localStorage.getItem(key)!)).not.toHaveProperty("discovered");
  await act(() => router.navigate(href.placeDetail("tower")));
  await act(() => router.navigate(paths.discover));
  expect(screen.getByText(`열린 곳 117 / ${places.length}`)).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!)).not.toHaveProperty("discovered");
  // 지역 목록·동네 상세도 동일한 게임 진행도를 표시한다.
  await act(() => router.navigate(href.district("namsan")));
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  await act(() => router.navigate(paths.placeList, { state: { area: "namsan" } }));
  fireEvent.click(screen.getByText("N서울타워"));
  await screen.findByText("지도에서 보기");
  await act(() => router.navigate(-1));
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  router.dispose();
});

it("옛 단순 열람 기록은 공개 장소와 숨은 명소 어느 쪽의 해금에도 영향을 주지 않는다", async () => {
  localStorage.setItem(
    "seoul404:local-v8:1",
    JSON.stringify({ discovered: ["night", "night", "unknown", "market", "tower"] }),
  );
  const { discoverRoutes } = await import("../discover/routes");
  const router = createMemoryRouter(discoverRoutes, {
    initialEntries: [{ pathname: paths.discover, state: { area: "mangwon" } }],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  expect(document.querySelector('.pm-pin[href="/places/night"]')).toBeNull();
  expect(document.querySelector('.pm-pin[href="/places/riverside"]')).toBeNull();
  router.dispose();
});

it("이미 개방된 유명한 곳은 게임 보상이거나 열람해도 다시 집계하지 않는다", async () => {
  localStorage.setItem(
    "seoul404:local-v8:1",
    JSON.stringify({
      best: { "1-1": 1, "1-2": 1, "1-3": 1, "1-4": 1 },
      viewedChapters: [1],
    }),
  );
  const { discoverRoutes } = await import("../discover/routes");
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter([...placesRoutes, ...discoverRoutes], {
    initialEntries: [href.district("namsan")],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 29 / 29")).toBeTruthy();
  fireEvent.click(screen.getByText("후암동 108계단"));
  await screen.findByText("지도에서 보기");
  await act(() => router.navigate(href.district("namsan")));
  expect(screen.getByText("열린 곳 29 / 29")).toBeTruthy();
  router.dispose();
});

it.each(["market", "night"])("%s 시트 손잡이는 누르거나 아래로 끌어 닫는다", async (id) => {
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(
    [...placesRoutes, { path: paths.discover, element: <div>지도</div> }],
    { initialEntries: [href.place(id)] },
  );
  render(<RouterProvider router={router} />);
  const handle = screen.getByRole("button", { name: "장소 정보 닫기" });
  const sheet = handle.closest("section")!;
  const from = { pointerId: 1, button: 0, isPrimary: true, clientX: 100, clientY: 400 };
  for (const end of [
    { clientY: 420 }, // 짧은 이동
    { clientY: 300 }, // 위쪽 드래그
    { clientY: 450, clientX: 260 }, // 가로 드래그
    { clientY: 490, cancel: true },
  ]) {
    const to = { ...from, ...end };
    fireEvent.pointerDown(handle, from);
    fireEvent.pointerMove(handle, to);
    if (end.cancel) fireEvent.pointerCancel(handle, to);
    fireEvent.pointerUp(handle, to);
    fireEvent.click(handle, { detail: 1 });
    expect(sheet.style.getPropertyValue("--sheet-drag")).toBe("");
    expect(router.state.location.pathname).toBe(href.place(id));
  }
  fireEvent.pointerDown(handle, from);
  fireEvent.pointerMove(handle, { ...from, clientY: 460 });
  expect(sheet.style.getPropertyValue("--sheet-drag")).toBe("60px");
  fireEvent.pointerUp(handle, { ...from, clientY: 460 });
  await screen.findByText("지도");
  await act(() => router.navigate(href.place(id)));
  fireEvent.click(screen.getByRole("button", { name: "장소 정보 닫기" }), { detail: 1 });
  await screen.findByText("지도");
  router.dispose();
});

it("망원시장 카드는 세로 원화를 쓰고 태그를 눌러도 요약 화면을 유지한다", async () => {
  const { District } = await import("./ui/District");
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter([{ path: "/", element: <District area="mangwon" /> }, ...placesRoutes]);
  render(<RouterProvider router={router} />);
  const card = screen.getByText("망원시장");
  const { placeArtSrc } = await import("./data/catalog");
  expect(card.querySelector("img")?.getAttribute("src")).toBe(placeArtSrc("/v8/travel/market.webp"));
  fireEvent.click(card);
  const tag = await screen.findByText("유명한 곳");
  expect(tag.closest("a")).toBeNull();
  const pointer = { pointerId: 1, button: 0, isPrimary: true, clientX: 340, clientY: 400 };
  fireEvent.pointerDown(tag, pointer);
  fireEvent.pointerUp(tag, { ...pointer, clientY: 320 });
  fireEvent.click(tag);
  fireEvent.click(screen.getByRole("heading", { name: "망원시장" }));
  expect(router.state.location.pathname).toBe(href.place("market"));
  const imageLink = screen.getByRole("link", { name: "망원시장 상세 보기" });
  expect(imageLink.tabIndex).toBe(0);
  expect(document.querySelectorAll('a[href="/places/market/detail"]')).toHaveLength(1);
  fireEvent.click(imageLink.querySelector("img")!);
  await screen.findByText("왜 좋은지");
  expect(router.state.location.pathname).toBe(href.placeDetail("market"));
  const icons = document.querySelectorAll(".tv-facts img");
  expect(icons.length).toBe(5);
  for (const icon of icons) expect(icon.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
  router.dispose();
});
