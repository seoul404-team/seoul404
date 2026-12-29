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

it("장소 상세에는 포포의 팁과 발바닥 저장 버튼이 나오고 분류 글자는 없다", async () => {
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(placesRoutes, { initialEntries: [href.placeDetail("tower")] });
  render(<RouterProvider router={router} />);
  await screen.findByText("포포의 팁");
  expect(screen.queryByText("볼거리 · 전망대")).toBeNull();
  const save = screen.getByRole("button", { name: "저장하기" });
  const outline = save.querySelector("i")!.style.maskImage;
  expect(outline).toContain("data:image/svg+xml");
  fireEvent.click(save);
  expect(save.getAttribute("aria-pressed")).toBe("true");
  expect(save.querySelector("i")!.style.maskImage).not.toBe(outline);
  expect(screen.queryByRole("button", { name: "장소 정보 닫기" })).toBeNull();
  router.dispose();
});

it.each(["food", "evening"])("상세에서 저장을 해제하고 다시 누르면 %s 그룹으로 돌아간다", async group => {
  const { storageKey } = await import("../progress/storage/key");
  localStorage.setItem(storageKey, JSON.stringify({
    saved: ["tower", "hanok"],
    savedIn: { tower: group, hanok: "rest" },
    saveGroups: [{ id: "evening", name: "야경", memo: "", shape: "heart" }],
  }));
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(placesRoutes, { initialEntries: [href.placeDetail("tower")] });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByRole("button", { name: "저장 취소" }));
  expect(JSON.parse(localStorage.getItem(storageKey)!)).toMatchObject({ saved: ["hanok"], savedIn: { hanok: "rest" } });
  fireEvent.click(screen.getByRole("button", { name: "저장하기" }));
  expect(JSON.parse(localStorage.getItem(storageKey)!)).toMatchObject({
    saved: ["hanok", "tower"], savedIn: { hanok: "rest", tower: group },
  });
  router.dispose();
});

it("잠긴 장소는 드래그하거나 상세 주소로 들어가도 포포와 사진이 나타나지 않는다", async () => {
  const { placesRoutes } = await import("./routes");
  const router = createMemoryRouter(placesRoutes, { initialEntries: [href.place("ilmi")] });
  render(<RouterProvider router={router} />);
  const handle = screen.getByRole("button", { name: /^숨은 명소 ·/ });
  fireEvent.pointerDown(handle, origin);
  fireEvent.pointerUp(handle, up);
  expect(router.state.location.pathname).toBe(href.place("ilmi"));
  await act(() => router.navigate(href.placeDetail("ilmi")));
  expect(document.querySelector("[data-place-detail]")).toBeNull();
  expect(screen.getByText("이름과 장소 정보는 게임을 깨면 보여요")).toBeTruthy();
  router.dispose();
});
