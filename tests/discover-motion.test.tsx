// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
afterEach(cleanup);

function visit(path: string) {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

it("축소된 지도에서도 손잡이가 손가락을 따라가고 취소하거나 놓으면 제자리로 정착한다", async () => {
  const router = visit(paths.discover);
  const panel = await screen.findByLabelText("추천 장소");
  const handle = screen.getByRole("button", { name: "이런 곳 어때요?" });
  Object.defineProperties(panel, {
    offsetWidth: { value: 430 },
    offsetTop: { value: 344 },
    getBoundingClientRect: { value: () => ({ top: 390.5, width: 215 }) },
  });
  const point = { pointerId: 1, button: 0, isPrimary: true, clientX: 90 };
  const drag = () => {
    fireEvent.pointerDown(handle, { ...point, clientY: 400 });
    fireEvent.pointerMove(handle, { ...point, clientY: 350 });
  };
  drag();
  expect(panel.style.getPropertyValue("--sm-drag-y")).toBe("337px");
  expect(panel.querySelector(".sm-content")?.hasAttribute("inert")).toBe(true);
  fireEvent.pointerCancel(handle, point);
  expect(panel.style.getPropertyValue("--sm-drag-y")).toBe("");
  expect(handle.getAttribute("aria-expanded")).toBe("false");
  drag();
  fireEvent.pointerUp(handle, { ...point, clientY: 350 });
  await screen.findByRole("button", { name: "이런 곳 어때요?", expanded: true });
  fireEvent.click(handle, { detail: 1 });
  expect(panel.querySelector(".sm-content")?.hasAttribute("inert")).toBe(false);
  expect(router.state.location.state.expanded).toBe(true);
  router.dispose();
});

it("추천 시트를 접는 도중에는 목록을 조작할 수 없고 다시 펼치면 종료 이벤트가 목록을 지우지 않는다", async () => {
  const router = visit(paths.discover);
  const panel = await screen.findByLabelText("추천 장소");
  const handle = screen.getByRole("button", { name: "이런 곳 어때요?" });
  fireEvent.click(handle);
  await screen.findByText("빌딩 숲에 숨은 서울");
  let finish!: () => void;
  const finished = new Promise<void>((resolve) => { finish = resolve; });
  Object.defineProperty(panel, "getAnimations", { value: () => [{ finished }] });
  fireEvent.click(screen.getByLabelText("지도 영역"));
  await screen.findByRole("button", { name: "이런 곳 어때요?", expanded: false });
  expect(panel.querySelector(".sm-content")?.hasAttribute("inert")).toBe(true);
  fireEvent.click(handle);
  await screen.findByRole("button", { name: "이런 곳 어때요?", expanded: true });
  await act(async () => finish());
  expect(panel.querySelector(".sm-content")?.hasAttribute("inert")).toBe(false);
  router.dispose();
});

it("가이드 목록에서 교통카드와 키오스크에 진입할 때만 모달 전환을 적용한다", async () => {
  const router = visit(href.guide("metro"));
  expect((await screen.findByRole("dialog")).hasAttribute("data-move-in")).toBe(false);
  await act(() => router.navigate(paths.guides));
  for (const label of ["교통카드 사기", "키오스크 주문", "계산하기"]) {
    fireEvent.click(await screen.findByText(label));
    const modal = await screen.findByRole("dialog");
    expect(modal.hasAttribute("data-move-in")).toBe(label !== "계산하기");
    fireEvent.keyDown(modal, { key: "Escape" });
    await screen.findByRole("heading", { name: "여행 가이드" });
  }
  router.dispose();
});
