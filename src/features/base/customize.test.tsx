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

async function openEditor(newRoom = false) {
  const { result } = renderHook(useGameStore);
  const room = newRoom ? undefined : { props: {}, popoDirection: 0 };
  act(() => result.current.update({ ...initialState(), room }));
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.customize] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));

it("처음 꾸밀 때 노을 방을 보여 주고 저장 전에는 기록을 바꾸지 않는다", async () => {
  const router = await openEditor(true);
  const position = (name: string) => {
    const { left, top } = button(name).parentElement!.style;
    return [left, top];
  };
  expect(position("포포")).toEqual(["278px", "399px"]);
  expect(button("포포").getAttribute("aria-description")).toBe("체크 셔츠 · 딸기 리본 · 왼쪽 앞");
  expect(position("배치한 포포의 캣타워")).toEqual(["68px", "357px"]);
  expect(position("배치한 딸기 케이크")).toEqual(["175px", "329px"]);
  expect(position("배치한 조개 진주 램프")).toEqual(["383px", "450px"]);
  expect(load().equipped).toEqual([]);
  expect(load().room).toBeUndefined();
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(button("포포").getAttribute("aria-description")).toBe("체크 셔츠 · 딸기 리본 · 왼쪽 앞");
  expect(load().equipped).toEqual(expect.arrayContaining([
    "살구 깅엄", "테라조", "월넛 우드", "한강", "저녁", "진열장 없음", "체크 셔츠", "딸기 리본",
  ]));
  expect(Object.keys(load().room!.props)).toHaveLength(10);
  fireEvent.click(screen.getByRole("link", { name: "꾸미기" }));
  await screen.findByText("가구");
  expect(position("배치한 딸기 케이크")).toEqual(["175px", "329px"]);
  click("포포 옷장");
  click("액세서리");
  click("벗기기");
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(button("포포").getAttribute("aria-description")).toBe("체크 셔츠 · 왼쪽 앞");
  expect(load().equipped).not.toContain("딸기 리본");
  router.dispose();
});

it("기지에서 현재 선택한 언어에 필요한 꾸미기 글꼴만 미리 준비한다", async () => {
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ ...initialState(), language: "English" }));
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.base] });
  const loadFont = vi.fn().mockResolvedValue([]);
  const fonts = { ready: Promise.resolve(), load: loadFont };
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  try {
    render(<RouterProvider router={router} />);
    await act(async () => { await fonts.ready; });
    expect(loadFont).not.toHaveBeenCalled();
    for (const [language, expected] of [
      ["한국어", ['600 14px "Room Extra"']],
      ["日本語", ['600 15px "Room JP"', '700 14px "Room JP"']],
      ["中文", []], // 중국어 가변 글꼴은 기지와 꾸미기에서 같은 파일을 쓴다.
    ] as const) {
      loadFont.mockClear();
      await act(async () => { result.current.update({ language }); });
      expect(loadFont.mock.calls.flat()).toEqual(expected);
    }
  } finally {
    Reflect.deleteProperty(document, "fonts");
    router.dispose();
  }
});

it("첫 가구는 요청 없이 원본을 표시하고 나머지는 스크롤에 맞춰 불러온다", async () => {
  const router = await openEditor();
  const thumbnails = [...document.querySelectorAll<HTMLImageElement>('button[data-group="2"] img')];
  expect(thumbnails).toHaveLength(98);
  for (const [i, img] of thumbnails.entries()) {
    expect(img.getAttribute("loading")).toBe(i < 12 ? "eager" : "lazy");
    expect(img.src).toMatch(i < 12 ? /^data:image\/png;base64,/ : /\/v8\/studio\/2-\d+\.png$/);
  }
  fireEvent.click(thumbnails[0]);
  expect(document.querySelector<HTMLImageElement>('.rm-prop[data-kind="2"] img')?.src).toBe(thumbnails[0].src);
  router.dispose();
});

it("방에서 다시 누르면 편집할 수 있고 목록에서 다시 누르면 배치가 해제된다", async () => {
  const router = await openEditor();
  click("가구");
  click("빈백");
  click("별밤 천체망원경");
  click("배치한 빈백");
  expect(button("배치한 빈백").getAttribute("aria-pressed")).toBe("true");
  click("배치한 빈백");
  expect(screen.getByRole("group", { name: "빈백 편집" })).toBeTruthy();
  click("돌리기");
  expect(button("배치한 빈백").getAttribute("aria-description")).toBe("뒷면");
  expect(button("배치한 별밤 천체망원경").getAttribute("aria-description")).toBe("정면");
  click("별밤 천체망원경");
  expect(screen.queryByRole("button", { name: "배치한 별밤 천체망원경" })).toBeNull();
  expect(button("배치한 빈백")).toBeTruthy();
  click("포포 옷장");
  click("액세서리");
  click("갓");
  click("갓");
  expect(button("포포 돌리기").getAttribute("aria-description")).toBe("정면");
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(load().equipped).toEqual(["빈백"]);
  expect(Object.keys(load().room!.props)).toEqual(["빈백"]);
  fireEvent.click(screen.getByRole("link", { name: /다음 아이템까지/ }));
  expect((await screen.findByRole("button", { name: "액세서리" })).getAttribute("aria-pressed")).toBe("true");
  expect(button("갓")).toBeTruthy();
  router.dispose();
});

it("끌었다가 돌아오거나 짧게 탭해도 배치와 위치가 유지되고 빼기로 해제된다", async () => {
  const router = await openEditor();
  click("가구");
  click("빈백");
  const beanbag = button("배치한 빈백");
  const initialX = beanbag.parentElement!.style.left;
  vi.spyOn(beanbag.closest(".rm-stage")!, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 430, 824),
  );
  beanbag.setPointerCapture = vi.fn();
  const touch = { pointerId: 4, pointerType: "touch", button: 0, clientX: 318, clientY: 278 };
  fireEvent.pointerDown(beanbag, touch);
  fireEvent.pointerMove(beanbag, { ...touch, clientX: 128 });
  fireEvent.pointerUp(beanbag, touch);
  fireEvent.click(beanbag);
  expect(button("배치한 빈백")).toBe(beanbag);
  expect(beanbag.parentElement?.style.left).toBe(initialX);
  fireEvent.click(beanbag.closest(".rm-scene")!);
  expect(screen.queryByRole("button", { name: "돌리기" })).toBeNull();
  fireEvent.pointerDown(beanbag, touch);
  fireEvent.pointerUp(beanbag, { ...touch, clientX: 320 });
  fireEvent.click(beanbag);
  expect(beanbag.parentElement?.style.left).toBe(initialX);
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
  click("빈백");
  const beanbag = button("배치한 빈백");
  const initialX = beanbag.parentElement!.style.left;
  const stage = beanbag.closest(".rm-stage")!;
  vi.spyOn(stage, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 215, 412));
  beanbag.setPointerCapture = vi.fn();
  const start = { pointerId: 8, pointerType: "touch", button: 0, clientX: 150, clientY: 135 };
  const end = { ...start, clientX: start.clientX + 42, clientY: start.clientY + 129 };
  const targetX = parseFloat(initialX) + 84;
  const targetY = parseFloat(beanbag.parentElement!.style.top) + 258;
  fireEvent.pointerDown(beanbag, start);
  expect(beanbag.setPointerCapture).toHaveBeenCalledWith(8);
  fireEvent.pointerMove(beanbag, end);
  expect(beanbag.parentElement?.style.left).toBe(targetX + "px");
  expect(beanbag.parentElement?.style.top).toBe(targetY + "px");
  expect(beanbag.closest(".rm-stage")?.querySelector(".rm-actions")).toBeTruthy();
  fireEvent.pointerCancel(beanbag, end);
  expect(beanbag.parentElement?.style.left).toBe(initialX);
  fireEvent.pointerDown(beanbag, start);
  fireEvent.pointerUp(beanbag, end);
  fireEvent.click(beanbag);
  expect(button("배치한 빈백")).toBe(beanbag);
  for (const direction of [directions[0], directions[4]]) {
    expect(beanbag.getAttribute("aria-description")).toBe(direction);
    click("돌리기");
  }
  click("돌리기");
  click("펼치기");
  click("별밤 천체망원경");
  click("정보");
  expect(screen.getByRole("dialog", { name: "별밤 천체망원경" })).toBeTruthy();
  click("확인");
  click("빼기");
  expect(screen.queryByRole("button", { name: "배치한 별밤 천체망원경" })).toBeNull();
  expect(load().equipped).toEqual([]);
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(load().room?.props).toEqual({ 빈백: { x: targetX, y: targetY, direction: 4 } });
  expect(button("배치한 빈백").parentElement?.style.left).toBe(targetX + "px");
  fireEvent.click(screen.getByRole("link", { name: "꾸미기" }));
  await screen.findByText("가구");
  click("가구");
  fireEvent.keyDown(button("배치한 빈백"), { key: "ArrowRight" });
  expect(button("배치한 빈백").parentElement?.style.left).toBe(targetX + 3 + "px");
  click("빼기");
  fireEvent.click(screen.getByRole("link", { name: "취소" }));
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(button("배치한 빈백").parentElement?.style.left).toBe(targetX + "px");
  router.dispose();
});

it("포포의 여덟 방향과 착용 상태는 함께 저장되고, 잠긴 옷은 착용되지 않는다", async () => {
  const router = await openEditor();
  click("포포 옷장");
  click("액세서리");
  click("노리개");
  expect(screen.getByText("별 4개를 모으면 열려요.")).toBeTruthy();
  click("확인");
  click("갓");
  const cat = button("포포 돌리기");
  const poses = new Set<string>();
  for (const direction of directions) {
    expect(cat.getAttribute("aria-description")).toBe("갓 · " + direction);
    poses.add(cat.innerHTML);
    fireEvent.click(cat);
  }
  expect(poses.size).toBe(8);
  expect(cat.getAttribute("aria-description")).toBe("갓 · 정면");
  expect(document.querySelector(".rm-selection")).toBeNull();
  click("벗기기");
  expect(cat.getAttribute("aria-description")).toBe("정면");
  click("방 꾸미기");
  click("포포");
  click("돌리기");
  click("포포 옷장");
  click("액세서리");
  click("갓");
  click("저장");
  await screen.findByRole("heading", { name: "Ch.1 남산" });
  expect(load().equipped).toEqual(["갓"]);
  expect(load().room?.popoDirection).toBe(1);
  expect(button("포포").getAttribute("aria-description")).toBe("갓 · 왼쪽 앞");
  router.dispose();
});

it.each([
  ["한국어", "가구", "빈백", "저장"],
  ["English", "Furniture", "Beanbag", "Save"],
  ["日本語", "家具", "ビーズソファ", "保存"],
  ["中文", "家具", "懒人椅", "保存"],
])("%s 가구를 선택하고 저장해도 기존 배치 키를 유지한다", async (language, tab, beanbag, save) => {
  const router = await openEditor();
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ language }));
  click(tab);
  click(beanbag);
  click(save);
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.base));
  expect(result.current.state.equipped).toContain("빈백");
  expect(result.current.state.room?.props["빈백"]).toBeTruthy();
  router.dispose();
});
