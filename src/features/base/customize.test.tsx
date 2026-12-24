// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor, renderHook, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { paths } from "../../shared/navigation/paths";
import { useGameStore } from "../progress";
import { initialState } from "../progress/model/progress";
import { load } from "../progress/storage/local";
import { directions } from "./model/room";
import { baseRoutes } from "./routes";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

async function openEditor() {
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ ...initialState(), room: undefined }));
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.customize] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));

it("방에서 다시 누르면 편집할 수 있고 목록에서 다시 누르면 배치가 해제된다", async () => {
  const router = await openEditor();
  click("가구");
  click("벤치");
  click("망원경");
  click("배치한 벤치");
  expect(button("배치한 벤치").getAttribute("aria-pressed")).toBe("true");
  click("배치한 벤치");
  expect(screen.getByRole("group", { name: "벤치 편집" })).toBeTruthy();
  click("돌리기");
  expect(button("배치한 벤치").getAttribute("aria-description")).toBe("왼쪽 앞");
  expect(button("배치한 망원경").getAttribute("aria-description")).toBe("정면");
  click("망원경");
  expect(screen.queryByRole("button", { name: "배치한 망원경" })).toBeNull();
  expect(button("배치한 벤치")).toBeTruthy();
  click("착용");
  click("갓");
  click("갓");
  expect(button("포포 돌리기").getAttribute("aria-description")).toBe("정면");
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(load().equipped).toEqual(["벤치"]);
  expect(Object.keys(load().room!.props)).toEqual(["벤치"]);
  router.dispose();
});

it("끌었다가 돌아오거나 짧게 탭해도 배치와 위치가 유지되고 빼기로 해제된다", async () => {
  const router = await openEditor();
  click("가구");
  click("벤치");
  const bench = button("배치한 벤치");
  vi.spyOn(bench.closest(".rm-stage")!, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 430, 392),
  );
  bench.setPointerCapture = vi.fn();
  const touch = { pointerId: 4, pointerType: "touch", button: 0, clientX: 318, clientY: 278 };
  fireEvent.pointerDown(bench, touch);
  fireEvent.pointerMove(bench, { ...touch, clientX: 128 });
  fireEvent.pointerUp(bench, touch);
  fireEvent.click(bench);
  expect(button("배치한 벤치")).toBe(bench);
  expect(bench.parentElement?.style.left).toBe("318px");
  fireEvent.click(bench.closest(".rm-scene")!);
  expect(screen.queryByRole("button", { name: "돌리기" })).toBeNull();
  fireEvent.pointerDown(bench, touch);
  fireEvent.pointerUp(bench, { ...touch, clientX: 320 });
  fireEvent.click(bench);
  expect(bench.parentElement?.style.left).toBe("318px");
  expect(screen.getByText("꾸민 물건 1개")).toBeTruthy();
  expect(button("돌리기")).toBeTruthy();
  click("빼기");
  expect(screen.getByText("꾸민 물건 0개")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "빼기" })).toBeNull();
  router.dispose();
});

it("축소 화면에서 터치로 잡은 위치를 유지하고 취소된 드래그는 복원한다", async () => {
  const router = await openEditor();
  click("가구");
  click("벤치");
  const bench = button("배치한 벤치");
  const stage = bench.closest(".rm-stage")!;
  vi.spyOn(stage, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 215, 196));
  bench.setPointerCapture = vi.fn();
  const start = { pointerId: 8, pointerType: "touch", button: 0, clientX: 150, clientY: 135 };
  const end = { ...start, clientX: 63, clientY: 88 };
  fireEvent.pointerDown(bench, start);
  expect(bench.setPointerCapture).toHaveBeenCalledWith(8);
  fireEvent.pointerMove(bench, end);
  expect(bench.parentElement?.style.left).toBe("144px");
  expect(bench.parentElement?.style.top).toBe("184px");
  expect(bench.parentElement?.querySelector(".rm-actions")).toBeTruthy();
  fireEvent.pointerCancel(bench, end);
  expect(bench.parentElement?.style.left).toBe("318px");
  fireEvent.pointerDown(bench, start);
  fireEvent.pointerUp(bench, end);
  fireEvent.click(bench);
  expect(button("배치한 벤치")).toBe(bench);
  for (const direction of directions) {
    expect(bench.getAttribute("aria-description")).toBe(direction);
    click("돌리기");
  }
  click("돌리기");
  click("망원경");
  click("정보");
  expect(screen.getByRole("dialog", { name: "망원경" })).toBeTruthy();
  click("확인");
  click("빼기");
  expect(screen.queryByRole("button", { name: "배치한 망원경" })).toBeNull();
  expect(load().equipped).toEqual([]);
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(load().room?.props).toEqual({ 벤치: { x: 144, y: 184, direction: 1 } });
  expect(button("배치한 벤치").parentElement?.style.left).toBe("144px");
  fireEvent.click(screen.getByRole("link", { name: "꾸미기" }));
  await screen.findByText("가구");
  click("가구");
  fireEvent.keyDown(button("배치한 벤치"), { key: "ArrowRight" });
  expect(button("배치한 벤치").parentElement?.style.left).toBe("147px");
  click("빼기");
  fireEvent.click(screen.getByRole("link", { name: "취소" }));
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(button("배치한 벤치").parentElement?.style.left).toBe("144px");
  router.dispose();
});

it("포포의 여덟 방향과 착용 상태는 함께 저장되고, 잠긴 옷은 착용되지 않는다", async () => {
  const router = await openEditor();
  click("노리개");
  expect(screen.getByText("별 4개를 모으면 열려요.")).toBeTruthy();
  click("확인");
  click("갓");
  const cat = button("포포 돌리기");
  const poses = new Set<string>();
  for (const direction of directions) {
    expect(cat.getAttribute("aria-description")).toBe("갓 · " + direction);
    poses.add(cat.innerHTML);
    click("돌리기");
  }
  expect(poses.size).toBe(8);
  expect(cat.getAttribute("aria-description")).toBe("갓 · 정면");
  expect(document.querySelector(".rm-selection")).toBeNull();
  click("벗기기");
  expect(cat.getAttribute("aria-description")).toBe("정면");
  click("가구");
  click("포포");
  click("돌리기");
  click("착용");
  click("갓");
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(load().equipped).toEqual(["갓"]);
  expect(load().room?.popoDirection).toBe(1);
  expect(button("포포").getAttribute("aria-description")).toBe("갓 · 왼쪽 앞");
  router.dispose();
});

it.each([
  ["한국어", "가구", "벤치", "저장"],
  ["English", "Furniture", "Bench", "Save"],
  ["日本語", "家具", "ベンチ", "保存"],
  ["中文", "家具", "长椅", "保存"],
])("%s 가구를 선택하고 저장해도 기존 배치 키를 유지한다", async (language, tab, bench, save) => {
  const router = await openEditor();
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ language }));
  click(tab);
  click(bench);
  click(save);
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.base));
  expect(result.current.state.equipped).toContain("벤치");
  expect(result.current.state.room?.props["벤치"]).toBeTruthy();
  router.dispose();
});
