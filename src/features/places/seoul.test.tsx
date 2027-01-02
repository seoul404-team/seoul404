// @vitest-environment jsdom
import "../../../tests/explorationSession";
import { act, cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { href, paths } from "../../shared/navigation/paths";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.resetModules();
});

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

it("서울 목록의 필터는 동네를 한 곳으로 제한하지 않고 지도에 돌아갈 때 유지된다", async () => {
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(
    [...placesRoutes, { path: paths.discover, element: <div>지도</div> }],
    {
      initialEntries: [paths.placeList],
    },
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByText("망원시장")).toBeTruthy();
  expect(screen.queryByText("광장시장")).toBeNull();
  expect(screen.getByText("N서울타워")).toBeTruthy();
  expect(screen.getByRole("link", { name: "카페·바" })).toBeTruthy();
  const container = screen.getByText("망원시장").closest("[data-restore-scroll]")!;
  const action = screen.getByRole("link", { name: "지도에서 보기" });
  expect(container.contains(action)).toBe(false);
  expect(container.getAttribute("data-restore-scroll")).toBe("places");
  fireEvent.click(screen.getByRole("link", { name: "맛집" }));
  await screen.findByRole("link", { name: "맛집", current: true });
  expect(screen.queryByText("N서울타워")).toBeNull();
  expect(await findListed("훈훈호떡")).toBeTruthy();
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByText("지도");
  expect(router.state.location).toMatchObject({ search: "", state: { filter: "먹거리" } });
  router.dispose();
});

it("망원동에서 실제로 연 숨은 명소에만 이름과 열린 자물쇠를 표시한다", async () => {
  localStorage.setItem(
    "seoul404:local-v9:1",
    JSON.stringify({
      best: { "1-1": 1, "1-2": 1, "1-3": 1, "5-1": 1, "2-1": 1 },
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
    screen.getByText("강변의 커다란 배").closest("a")?.getAttribute("href"),
  ).toBe("/places/night");
  expect(screen.getByText("망원동 게임하러 가기").getAttribute("href")).toBe(paths.gameList);
  router.dispose();
});

it("지도, 목록, 요약, 상세 및 저장은 초기 개방 수를 바꾸지 않는다", async () => {
  const key = "seoul404:local-v9:1";
  localStorage.setItem(key, JSON.stringify({ saved: ["tower"] }));
  const { placesRoutes } = await import("./routes");
  const { discoverRoutes } = await import("../discover/routes");
  const { places } = await import("./data/catalog");
  const router = createMemoryRouter([...placesRoutes, ...discoverRoutes], {
    initialEntries: [{ pathname: paths.discover, state: { mapArea: "namsan" } }],
  });
  function findSeoulListLink() {
    const input = screen.getByLabelText<HTMLInputElement>("장소 검색");
    fireEvent.change(input, { target: { value: "서울" } });
    fireEvent.submit(input.form!);
    fireEvent.click(screen.getByRole("button", { name: "지도로 서울 전체 보기" }));
    // 지도가 서울 전체로 다 움직인 뒤에 이름이 바뀐다.
    return screen.findByRole("link", { name: `서울 전체 보기 · 열린 곳 117/${places.length}` }, { timeout: 10000 });
  }

  render(<RouterProvider router={router} />);
  expect(screen.getByLabelText("N서울타워").dataset.saved).toBe("true");
  fireEvent.click(await findSeoulListLink());
  await screen.findByText("장소 목록");
  expect(screen.getByText(`열린 곳 117 / ${places.length}`)).toBeTruthy();
  fireEvent.click(screen.getByText("망원시장"));
  const card = within(await screen.findByLabelText("장소 요약"));
  fireEvent.click(card.getByRole("button", { name: "저장" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: /가고 싶은 곳/ }));
  fireEvent.click(within(screen.getByRole("dialog", { name: "어디에 저장할까냥?" })).getByRole("button", { name: "저장" }));
  fireEvent.click(card.getByRole("button", { name: "망원시장" }));
  await screen.findByText("포포의 팁");
  await act(() => router.navigate(href.place("market")));
  await act(() => router.navigate(paths.discover));
  await findSeoulListLink();
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ saved: ["tower", "market"] });
  expect(JSON.parse(localStorage.getItem(key)!)).not.toHaveProperty("discovered");
  await act(() => router.navigate(href.placeDetail("tower")));
  await act(() => router.navigate(paths.discover));
  await findSeoulListLink();
  expect(JSON.parse(localStorage.getItem(key)!)).not.toHaveProperty("discovered");
  // 지역 목록·동네 상세도 동일한 게임 진행도를 표시한다.
  await act(() => router.navigate(href.district("namsan")));
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  await act(() => router.navigate(href.districtPlaces("namsan")));
  fireEvent.click(screen.getByText("N서울타워"));
  await screen.findByLabelText("장소 요약");
  await act(() => router.navigate(-1));
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  router.dispose();
}, 20000);

it("옛 단순 열람 기록은 공개 장소와 숨은 명소 어느 쪽의 해금에도 영향을 주지 않는다", async () => {
  localStorage.setItem(
    "seoul404:local-v9:1",
    JSON.stringify({ discovered: ["night", "night", "unknown", "market", "tower"] }),
  );
  const { discoverRoutes } = await import("../discover/routes");
  const { byId } = await import("./model/place");
  const router = createMemoryRouter(discoverRoutes, {
    initialEntries: [href.district("mangwon")],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  for (const id of ["night", "riverside"]) expect(screen.queryByText(byId(id)!.name)).toBeNull();
  router.dispose();
});

it("이미 개방된 유명한 곳은 게임 보상이거나 열람해도 다시 집계하지 않는다", async () => {
  localStorage.setItem(
    "seoul404:local-v9:1",
    JSON.stringify({
      best: { "1-1": 3, "1-2": 1, "1-3": 1, "5-1": 1 },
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
  await screen.findByLabelText("장소 요약");
  await act(() => router.navigate(href.district("namsan")));
  expect(screen.getByText("열린 곳 29 / 29")).toBeTruthy();
  router.dispose();
});

it("잠긴 장소는 손잡이로 높이를 바꾸고 아래로 끌거나 닫기 버튼으로 나간다", async () => {
  const id = "night", background = "망원동";
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(
    [...placesRoutes, { path: paths.discover, element: <div>지도</div> },
      { path: href.district("mangwon"), element: <div>망원동</div> }],
    { initialEntries: [href.place(id)] },
  );
  render(<RouterProvider router={router} />);
  const handle = screen.getByRole("button", { name: /^숨은 명소 ·/ });
  const sheet = handle.closest("section")!;
  expect(sheet.dataset.step).toBe("1");
  for (const step of ["2", "0", "1"]) {
    fireEvent.click(handle);
    expect(sheet.dataset.step).toBe(step);
    expect(handle.getAttribute("aria-expanded")).toBe(String(step !== "0"));
    expect(!!sheet.querySelector(".tv-lock-body[hidden]")).toBe(step === "0");
  }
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
  await screen.findByText(background);
  await act(() => router.navigate(href.place(id)));
  fireEvent.click(screen.getByRole("button", { name: "장소 정보 닫기" }), { detail: 1 });
  await screen.findByText(background);
  router.dispose();
});

it("망원시장 카드는 장소 주소로 연결하고 상세에는 영업시간과 가는 법이 나온다", async () => {
  const { District } = await import("./ui/District");
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter([{ path: "/", element: <District area="mangwon" /> }, ...placesRoutes]);
  render(<RouterProvider router={router} />);
  const card = screen.getByText("망원시장");
  expect(card.closest("a")?.getAttribute("href")).toBe(href.place("market"));
  await act(() => router.navigate(href.placeDetail("market")));
  await screen.findByText("포포의 팁");
  for (const label of ["영업시간", "대표 가격", "가는 법"]) expect(screen.getByText(label)).toBeTruthy();
  router.dispose();
});
