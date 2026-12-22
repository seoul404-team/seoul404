// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { href } from "../../shared/navigation/paths";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.resetModules();
});

const origin = { pointerId: 1, button: 0, isPrimary: true, clientX: 130, clientY: 420 };
const up = { ...origin, clientY: 350 };

it("남산 장소 시트를 위로 끌 때만 전환하고 뒤로 가면 원래 상태를 복원한다", async () => {
  const { placesRoutes } = await import("./routes");
  const state = { filter: "볼거리", fromMap: true, selected: "tower" };
  const router = createMemoryRouter(placesRoutes, { initialEntries: [{ pathname: href.place("tower"), state }] });
  render(<RouterProvider router={router} />);
  const handle = screen.getByRole("button", { name: "장소 정보 닫기" });
  const sheet = handle.closest("section")!;
  for (const target of [screen.getByText("유명한 곳"), screen.getByRole("link", { name: "N서울타워 상세 보기" })]) {
    fireEvent.pointerDown(target, origin);
    fireEvent.pointerUp(target, up);
    expect(router.state.location.pathname).toBe(href.place("tower"));
  }
  fireEvent.pointerDown(handle, origin);
  fireEvent.pointerMove(handle, up);
  expect(sheet.style.getPropertyValue("--sheet-drag")).toBe("-48px");
  fireEvent.pointerCancel(handle, up);
  fireEvent.pointerUp(handle, up);
  expect(router.state.location.pathname).toBe(href.place("tower"));
  fireEvent.pointerDown(sheet, origin);
  fireEvent.pointerUp(sheet, up);
  await screen.findByText("왜 좋은지");
  expect(router.state.location).toMatchObject({ pathname: href.placeDetail("tower"), state: { ...state, fromSheet: "tower" } });
  expect(document.querySelector(".tv-sheet-transition")).toBeTruthy();
  expect(document.querySelector(".tv-popo")?.getAttribute("data-pose")).toBe("peek");
  await act(() => router.navigate(-1));
  expect(router.state.location.state).toEqual(state);
  fireEvent.click(screen.getByRole("link", { name: "N서울타워 상세 보기" }));
  await screen.findByText("왜 좋은지");
  expect(document.querySelector(".tv-sheet-transition")).toBeNull();
  router.dispose();
});

it("잠긴 장소는 드래그하거나 상세 주소로 들어가도 포포와 사진이 나타나지 않는다", async () => {
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(placesRoutes, { initialEntries: [href.place("ilmi")] });
  render(<RouterProvider router={router} />);
  const handle = screen.getByRole("button", { name: "장소 정보 닫기" });
  fireEvent.pointerDown(handle, origin);
  fireEvent.pointerUp(handle, up);
  expect(router.state.location.pathname).toBe(href.place("ilmi"));
  await act(() => router.navigate(href.placeDetail("ilmi")));
  expect(document.querySelector(".tv-detail, .tv-popo")).toBeNull();
  expect(screen.getByText("정확한 위치와 이름은 게임을 깨면 보여요")).toBeTruthy();
  router.dispose();
});

it("시안의 25곳에만 지정된 포즈와 문구를 표시한다", async () => {
  const { places } = await import("./data/catalog");
  const { PlacePopo, hasPlaceScene } = await import("./ui/PlacePopo");
  const scenes = places.filter(p => hasPlaceScene(p.id));
  expect(scenes).toHaveLength(25);
  expect(scenes.every(p => p.area === "namsan")).toBe(true);
  const { rerender, container } = render(<PlacePopo id="market" />);
  expect(container.firstChild).toBeNull();
  for (const [id, pose, text] of [
    ["tower", "peek", "여기야!"], ["park", "run", "같이 걷자!"], ["tonkatsu", "hop", "맛있겠다!"],
    ["comfortable", "walk", "쉬어 가자!"], ["ilmi", "jump", "찾았다!"],
  ]) {
    rerender(<PlacePopo id={id} />);
    expect(container.querySelector(".tv-popo")?.getAttribute("data-pose")).toBe(pose);
    expect(screen.getByText(text)).toBeTruthy();
  }
});
