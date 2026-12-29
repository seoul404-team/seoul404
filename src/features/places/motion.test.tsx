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

it("장소 상세에는 지정된 포포가 나오고 옛 요약 시트는 남지 않는다", async () => {
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(placesRoutes, { initialEntries: [href.placeDetail("tower")] });
  render(<RouterProvider router={router} />);
  await screen.findByText("왜 좋은지");
  expect(document.querySelector(".tv-popo")?.getAttribute("data-pose")).toBe("peek");
  expect(screen.queryByRole("button", { name: "장소 정보 닫기" })).toBeNull();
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
  expect(screen.getByText("이름과 장소 정보는 게임을 깨면 보여요")).toBeTruthy();
  router.dispose();
});

it("시안의 25곳에만 지정된 포즈와 문구를 표시한다", async () => {
  const { places } = await import("./data/catalog");
  const { PlacePopo } = await import("./ui/PlacePopo");
  const scenes = places.filter(p => {
    const { container, unmount } = render(<PlacePopo id={p.id} />);
    const shown = !!container.firstChild;
    unmount();
    return shown;
  });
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
