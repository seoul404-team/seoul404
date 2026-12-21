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
  expect(screen.getByText("광장시장").closest("a")?.getAttribute("href")).toBe("/places/gwangjang");
  expect(screen.getByText("N서울타워")).toBeTruthy();
  expect(screen.queryByText("꿀호떡 골목")).toBeNull();
  expect(screen.queryByRole("link", { name: "카페/바" })).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: "먹거리" }));
  await screen.findByRole("link", { name: "먹거리", current: true });
  expect(screen.queryByText("N서울타워")).toBeNull();
  expect(screen.getByText("망원시장")).toBeTruthy();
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
  expect(screen.getByText("열린 곳 1 / 6")).toBeTruthy();
  expect(screen.getByText("꿀호떡 골목").closest("a")?.getAttribute("href")).toBe("/places/hotteok");
  expect(screen.queryByText("한강 야경 명소")).toBeNull();
  expect(screen.getByText("밤에 빛나는 전망 자리").closest("a")?.getAttribute("href")).toBe(
    "/places/night",
  );
  expect(screen.getByText("망원동 게임하러 가기").getAttribute("href")).toBe(paths.gameList);
  router.dispose();
});

it("서울 지도에서는 저장이나 목록 노출로 발견되지 않고, 공개 장소의 요약과 상세를 합쳐 한 번만 집계한다", async () => {
  const key = "seoul404:local-v8:1";
  localStorage.setItem(key, JSON.stringify({ saved: ["tower"] }));
  const { placesRoutes } = await import("./routes");
  const { discoverRoutes } = await import("../discover/routes");
  const { places } = await import("./data/catalog");
  const router = createMemoryRouter([...placesRoutes, ...discoverRoutes], {
    initialEntries: [paths.discover],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText(`열린 곳 0 / ${places.length}`)).toBeTruthy();
  const districtPin = () =>
    screen.getByLabelText("망원동 동네 보기").querySelector("img")?.getAttribute("src");
  expect(districtPin()).toBe("/v8/discover/telescope-unfound.svg");
  expect(screen.getByLabelText("남산 동네 보기").querySelector("img")?.getAttribute("src")).toBe(
    "/v8/discover/drone-unfound.svg",
  );
  fireEvent.click(screen.getByLabelText("목록으로 보기"));
  await screen.findByText("장소 목록");
  expect(screen.getByText(`열린 곳 0 / ${places.length}`)).toBeTruthy();
  fireEvent.click(screen.getByText("망원시장"));
  fireEvent.click(await screen.findByText("저장하기"));
  fireEvent.click(screen.getByLabelText("망원시장 상세 보기"));
  await screen.findByText("왜 좋은지");
  await act(() => router.navigate(href.place("market")));
  await act(() => router.navigate(paths.discover));
  expect(screen.getByText(`열린 곳 1 / ${places.length}`)).toBeTruthy();
  expect(districtPin()).toBe("/v8/discover/telescope.svg");
  expect(JSON.parse(localStorage.getItem(key)!).discovered).toEqual(["market"]);
  await act(() => router.navigate(href.placeDetail("tower")));
  await act(() => router.navigate(paths.discover));
  expect(screen.getByText(`열린 곳 2 / ${places.length}`)).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!).discovered).toEqual(["market", "tower"]);
  router.dispose();
});

it("방문 기록에 잠긴 장소의 ID가 있어도 클리어 전에는 지도 핀이 열리지 않는다", async () => {
  localStorage.setItem(
    "seoul404:local-v8:1",
    JSON.stringify({ discovered: ["night", "night", "unknown"] }),
  );
  const { discoverRoutes } = await import("../discover/routes");
  const router = createMemoryRouter(discoverRoutes, {
    initialEntries: [{ pathname: paths.discover, state: { area: "mangwon" } }],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 0 / 6")).toBeTruthy();
  const night = screen.getByLabelText(/숨은 명소 · 밤에 빛나는/);
  expect(night.querySelector("img")?.getAttribute("src")).toBe("/v8/discover/telescope-unfound.svg");
  router.dispose();
});

it("공개 장소가 클리어 보상과 방문 기록 양쪽에 있어도 중복 집계하지 않는다", async () => {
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
  expect(screen.getByText("열린 곳 7 / 29")).toBeTruthy();
  fireEvent.click(screen.getByText("후암동 108계단"));
  await screen.findByText("지도에서 보기");
  await act(() => router.navigate(href.district("namsan")));
  expect(screen.getByText("열린 곳 7 / 29")).toBeTruthy();
  router.dispose();
});
