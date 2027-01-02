// @vitest-environment jsdom
import "../../../tests/explorationSession";
import { act, cleanup, fireEvent, render, waitFor, renderHook, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { paths } from "../../shared/navigation/paths";
import { setOpenAll, useGameStore } from "../progress";
import { initialState } from "../progress/model/progress";
import { load } from "../progress/storage/local";
import { directions } from "./model/room";
import { baseRoutes } from "./routes";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  setOpenAll(false);
  sessionStorage.clear();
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

it("장소 필터에서 해금 조건을 확인하고 획득한 액자를 물건과 함께 저장한다", async () => {
  const router = await openEditor();
  click("기념품");
  expect(screen.getByText("기념품 30")).toBeTruthy();
  expect(screen.queryByText(/종류:/)).toBeNull();
  expect(screen.getByText("기념품 30").parentElement?.contains(button("초기화"))).toBe(true);
  expect(screen.queryByRole("button", { name: "장소" })).toBeNull();
  click("전체");
  fireEvent.pointerDown(button("기념품"));
  expect(screen.queryByRole("button", { name: "장소" })).toBeNull();
  click("전체");
  fireEvent.keyDown(button("장소"), { key: "Escape" });
  expect(screen.queryByRole("button", { name: "장소" })).toBeNull();
  click("전체");
  click("장소");
  expect(button("장소").getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("button", { name: "물건" })).toBeNull();
  expect(screen.getByText("기념품 14")).toBeTruthy();
  click("서울함공원");
  expect(screen.getByText(/2-3 한강 드론쇼/)).toBeTruthy();
  click("목록으로");
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ best: { "1-2": 1, "5-2": 3 } }));
  expect(screen.queryByText("보유만")).toBeNull();
  expect(screen.getByText("기념품 14")).toBeTruthy();
  expect(button("뜰안")).toBeTruthy();
  expect(button("서울함공원").getAttribute("data-locked")).toBe("true");
  click("다산성곽길");
  const frame = button("배치한 다산성곽길");
  expect(frame.querySelector("img")?.getAttribute("src")).toBeTruthy();
  fireEvent.click(frame);
  expect(screen.queryByRole("button", { name: "돌리기" })).toBeNull();
  expect(button("빼기")).toBeTruthy();
  expect(button("정보")).toBeTruthy();
  fireEvent.keyDown(frame, { key: "ArrowRight" });
  // 방에 놓은 아이템을 누르면 그 아이템의 목록 전체로 돌아간다.
  click("전체");
  click("물건");
  click("돈까스 접시");
  click("저장");
  await screen.findByRole("link", { name: "꾸미기" });
  const saved = load();
  expect(saved.equipped).toEqual(["다산성곽길", "돈까스 접시"]);
  expect(saved.room?.props["다산성곽길"]).toBeTruthy();
  expect(button("배치한 다산성곽길")).toBeTruthy();
  router.dispose();
});

it("처음 꾸밀 때 지구의 밤을 보여 주고 저장 전에는 기록을 바꾸지 않는다", async () => {
  const router = await openEditor(true);
  const position = (name: string) => {
    const { left, top } = button(name).parentElement!.style;
    return [left, top];
  };
  expect(position("포포")).toEqual(["215px", "366px"]);
  expect(button("포포").getAttribute("aria-description")).toBe("왼쪽 앞");
  expect(position("배치한 달걀 수면 캡슐")).toEqual(["71px", "354px"]);
  expect(position("배치한 별자리 제도대")).toEqual(["350px", "366px"]);
  expect(position("배치한 미니 로봇")).toEqual(["137px", "390px"]);
  expect(load().equipped).toEqual([]);
  expect(load().room).toBeUndefined();
  click("저장");
  await screen.findByRole("link", { name: "꾸미기" });
  expect(button("포포").getAttribute("aria-description")).toBe("왼쪽 앞");
  expect(button("포포").querySelector(".rm-popo-neutral path")).toBeTruthy();
  expect(button("포포").querySelector(".rm-popo-tilt-pose path")).toBeTruthy();
  expect(button("포포").querySelector('[transform*="rotate"]')).toBeNull();
  expect(load().equipped).toEqual(expect.arrayContaining([
    "화이트 메탈", "은색 바닥", "미드나잇", "지구", "밤", "진열장 없음", "수면 캡슐", "별빛 접이식 작업대", "행성", "미니 로봇",
  ]));
  expect(Object.keys(load().room!.props)).toHaveLength(5);
  fireEvent.click(screen.getByRole("link", { name: "꾸미기" }));
  await screen.findByText("가구");
  expect(position("배치한 별자리 제도대")).toEqual(["350px", "366px"]);
  click("포포 옷장");
  click("액세서리");
  click("갓");
  click("벗기기");
  click("저장");
  await screen.findByRole("link", { name: "꾸미기" });
  expect(button("포포").getAttribute("aria-description")).toBe("왼쪽 앞");
  expect(load().equipped).not.toContain("딸기 리본");
  router.dispose();
});

it("기지 첫 진입과 꾸미기 취소 직후에 같은 지구의 밤과 하단 링크를 표시한다", async () => {
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ ...initialState(), room: undefined, equipped: ["갓"] }));
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.base] });
  render(<RouterProvider router={router} />);
  const checkBase = async () => {
    const edit = await screen.findByRole("link", { name: "꾸미기" });
    expect(screen.queryByRole("heading", { name: /Ch\./ })).toBeNull();
    expect(screen.getByRole("link", { name: /다음 아이템까지/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /서울 데이터 복구율/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /게임하기/ })).toBeTruthy();
    expect(button("포포").getAttribute("aria-description")).toBe("갓 · 왼쪽 앞");
    expect(button("포포").querySelector('[transform*="rotate"]')).toBeNull();
    expect(button("배치한 달걀 수면 캡슐")).toBeTruthy();
    expect(document.querySelector(".rm-scene")?.getAttribute("data-period")).toBe("4");
    return edit;
  };
  fireEvent.click(await checkBase());
  await screen.findByRole("button", { name: "가구" });
  expect(button("배치한 별자리 제도대")).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: "취소" }));
  await checkBase();
  expect(load().room).toBeUndefined();
  expect(load().equipped).toEqual(["갓"]);
  router.dispose();
});

it("자유 모드는 한강 노을과 리본을 쓰고 탐사 편집 기록과 섞이지 않는다", async () => {
  const router = await openEditor(true);
  click("빈백");
  act(() => setOpenAll(true));
  expect(document.querySelector(".rm-scene")?.getAttribute("data-period")).toBe("3");
  expect(button("포포").getAttribute("aria-description")).toContain("딸기 리본");
  expect(button("배치한 포포의 캣타워")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "배치한 빈백" })).toBeNull();
  click("바닥");
  click("오크 마루");
  click("저장");
  await screen.findByRole("link", { name: "꾸미기" });
  act(() => setOpenAll(false));
  expect(document.querySelector(".rm-scene [data-view]")?.getAttribute("data-view")).toBe("6");
  expect(document.querySelector(".rm-scene [data-floor]")?.getAttribute("data-floor")).toBe("0");
  act(() => setOpenAll(true));
  expect(document.querySelector(".rm-scene [data-floor]")?.getAttribute("data-floor")).toBe("3");
  router.dispose();
});

it("포포와 말풍선을 번갈아 누르면 동작과 대사가 함께 바뀌고 편집 상태는 그대로다", async () => {
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ ...initialState(), room: undefined, equipped: ["노란 우비"] }));
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.base] });
  render(<RouterProvider router={router} />);
  await screen.findByRole("button", { name: "포포와 대화" });
  const before = result.current.state;
  const scene = document.querySelector(".rm-scene")!;
  const lines = new Set<string>();
  const motions = new Set<string>();
  const firstLine = button("포포와 대화").textContent;
  for (let i = 0; i < 54; i++) {
    lines.add(button("포포와 대화").textContent!);
    motions.add(scene.getAttribute("data-reaction")!);
    click(i % 2 ? "포포와 대화" : "포포");
    expect(button("포포").getAttribute("aria-description")).toContain("노란 우비");
  }
  expect(lines.size).toBe(54);
  expect(motions.size).toBe(6);
  expect(button("포포와 대화").textContent).toBe(firstLine);
  expect(result.current.state).toEqual(before);
  fireEvent.click(screen.getByRole("link", { name: "꾸미기" }));
  await screen.findByRole("button", { name: "가구" });
  expect(screen.queryByRole("button", { name: "포포와 대화" })).toBeNull();
  router.dispose();
});

it("짧은 화면에서 말풍선을 포포 옆으로 옮기고 넓어지면 원래 위치로 복원한다", async () => {
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.base] });
  render(<RouterProvider router={router} />);
  const bubble = await screen.findByRole("button", { name: "포포와 대화" });
  const pane = document.querySelector("[data-room-scroll]")!;
  const stage = document.querySelector(".rm-stage")!;
  const pet = document.querySelector<HTMLElement>(".rm-pet")!;
  const y = parseFloat(pet.style.top);
  const scale = 0.8;
  const box = (top: number, height: number) => new DOMRect(0, top, 430 * scale, height);
  const room = vi.spyOn(stage, "getBoundingClientRect").mockReturnValue(box(70 - y * scale, 400));
  for (const name of ["stars", "customize"]) {
    vi.spyOn(document.querySelector(`[data-tour="${name}"]`)!, "getBoundingClientRect")
      .mockReturnValue(box(10, name === "stars" ? 52 : 44));
  }
  const dock = vi.spyOn(document.querySelector('[data-tour="recovery"]')!, "getBoundingClientRect")
    .mockReturnValue(box(148, 66));
  vi.spyOn(bubble, "offsetHeight", "get").mockReturnValue(44);
  fireEvent.scroll(pane);
  const top = stage.getBoundingClientRect().top + parseFloat(bubble.style.top) * scale;
  expect(bubble.hasAttribute("data-side")).toBe(true);
  expect(top).toBeGreaterThan(62);
  expect(top + 44 * scale).toBeLessThan(148);

  dock.mockReturnValue(box(430, 66));
  room.mockReturnValue(box(0, 400));
  fireEvent.scroll(pane);
  expect(bubble.hasAttribute("data-side")).toBe(false);
  expect(bubble.style.top).toBe(y - 100 + "px");
  router.dispose();
});

it("말풍선은 마지막 클릭부터 2.5초 뒤에 사라지고 포포를 다시 누르면 다음 대사를 한다", async () => {
  const router = createMemoryRouter(baseRoutes, { initialEntries: [paths.base] });
  render(<RouterProvider router={router} />);
  await screen.findByRole("button", { name: "포포" });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const scene = document.querySelector(".rm-scene")!;
  const pet = button("포포");
  const tap = { pointerType: "touch", pointerId: 7, isPrimary: true, button: 0, clientX: 95, clientY: 90 };
  fireEvent.pointerDown(pet, tap);
  fireEvent.pointerUp(pet, tap);
  expect(scene.getAttribute("data-reaction")).toBe("tilt");
  fireEvent.click(pet, { detail: 1 });
  expect(scene.getAttribute("data-reaction")).toBe("tilt");
  act(() => vi.advanceTimersByTime(2000));
  click("포포와 대화");
  const second = button("포포와 대화").textContent;
  act(() => vi.advanceTimersByTime(2499));
  expect(button("포포와 대화").textContent).toBe(second);
  act(() => vi.advanceTimersByTime(1));
  expect(screen.queryByRole("button", { name: "포포와 대화" })).toBeNull();
  expect(scene.hasAttribute("data-reaction")).toBe(false);
  click("포포");
  expect(button("포포와 대화").textContent).not.toBe(second);
  router.dispose();
});

it("기본 방 미리보기는 되돌리거나 취소할 수 있으며 저장해야만 바뀐다", async () => {
  const router = await openEditor();
  click("초기화");
  expect(button("배치한 별자리 제도대")).toBeTruthy();
  click("되돌리기");
  expect(screen.queryByRole("button", { name: "배치한 별자리 제도대" })).toBeNull();
  click("초기화");
  fireEvent.click(screen.getByRole("link", { name: "취소" }));
  const edit = await screen.findByRole("link", { name: "꾸미기" });
  expect(load().equipped).toEqual([]);
  fireEvent.click(edit);
  await screen.findByRole("button", { name: "초기화" });
  click("초기화");
  click("저장");
  await screen.findByRole("link", { name: "꾸미기" });
  expect(load().equipped).toContain("지구");
  expect(load().room!.props["별빛 접이식 작업대"]).toEqual({ x: 350, y: 366, direction: 0 });
  router.dispose();
});

it("바닥을 연달아 바꾸거나 다시 눌러도 체크와 방의 재질이 즉시 일치한다", async () => {
  const router = await openEditor(true);
  click("바닥");
  const floor = () => document.querySelector<HTMLElement>(".rm-scene [data-floor]")!;
  function check(name: string, index: number) {
    expect(button(name).getAttribute("aria-pressed")).toBe("true");
    expect(document.querySelectorAll('button[data-group="4"][aria-pressed="true"]')).toHaveLength(1);
    expect(floor().dataset.floor).toBe(String(index));
    return floor().style.backgroundImage;
  }
  click("오크 마루");
  const oak = check("오크 마루", 3);
  click("자작나무 헤링본");
  const birch = check("자작나무 헤링본", 5);
  click("밀크티 테라조");
  const terrazzo = check("밀크티 테라조", 8);
  const parquet = "쪽매 모자이크 마루";
  click(parquet);
  const mosaic = check(parquet, 16);
  expect(new Set([oak, birch, terrazzo, mosaic]).size).toBe(4);
  click(parquet);
  expect(check(parquet, 16)).toBe(mosaic);
  click("되돌리기");
  expect(check("밀크티 테라조", 8)).toBe(terrazzo);
  click(parquet);
  click("저장");
  await screen.findByRole("link", { name: "꾸미기" });
  expect(floor().style.backgroundImage).toBe(mosaic);
  expect(load().equipped).toContain(parquet);
  router.dispose();
});

it("편집 전에 방문 정보가 갱신되면 즉시 기본 방을 표시하고 편집 중인 배치는 유지한다", async () => {
  const router = await openEditor();
  const { result } = renderHook(useGameStore);
  expect(screen.queryByRole("button", { name: "배치한 달걀 수면 캡슐" })).toBeNull();
  act(() => result.current.update({ room: undefined, equipped: ["벤치", "flip:벤치"] }));
  expect(button("배치한 달걀 수면 캡슐")).toBeTruthy();
  click("별밤 천체망원경");
  act(() => result.current.update({ sound: false }));
  expect(button("배치한 별밤 천체망원경")).toBeTruthy();
  expect(button("배치한 달걀 수면 캡슐")).toBeTruthy();
  expect(load().equipped).toEqual(["벤치", "flip:벤치"]);
  router.dispose();
});

it("글꼴 요청이 멈춰도 기지에서 꾸미기를 열고 X로 돌아갈 수 있다", async () => {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: new Promise(() => {}), load: vi.fn(() => new Promise(() => {})) },
  });
  try {
    const router = await openEditor();
    const close = document.querySelector<HTMLAnchorElement>('.rm-tools a[href="/base"]')!;
    fireEvent.click(close);
    expect(await screen.findByRole("link", { name: "꾸미기" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /Ch\./ })).toBeNull();
    router.dispose();
  } finally {
    Reflect.deleteProperty(document, "fonts");
  }
});

it("첫 가구는 요청 없이 원본을 표시하고 나머지는 스크롤에 맞춰 불러온다", async () => {
  const router = await openEditor();
  const thumbnails = [...document.querySelectorAll<HTMLImageElement>('button[data-group="2"] img')];
  expect(thumbnails).toHaveLength(98);
  for (const [i, img] of thumbnails.entries()) {
    const name = img.closest("button")!.value;
    const bundled = i < 12 || ["포포의 캣타워", "별빛 접이식 작업대", "원목 책상", "대리석 사이드 테이블"].includes(name);
    expect(img.getAttribute("loading")).toBe(bundled ? "eager" : "lazy");
    expect(img.src).toMatch(bundled ? /^data:image\/png;base64,/ : /\/v8\/studio\/2-\d+\.png$/);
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
  await screen.findByRole("link", { name: "꾸미기" });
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
  for (const label of ["돌리기", "빼기", "정보"]) {
    const action = button(label);
    expect(action.textContent).toBe("");
    expect(action.title).toBe(label);
    expect(action.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
  }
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
  await screen.findByRole("link", { name: "꾸미기" });
  expect(load().room?.props).toEqual({ 빈백: { x: targetX, y: targetY, direction: 4 } });
  expect(button("배치한 빈백").parentElement?.style.left).toBe(targetX + "px");
  fireEvent.click(screen.getByRole("link", { name: "꾸미기" }));
  await screen.findByText("가구");
  click("가구");
  fireEvent.keyDown(button("배치한 빈백"), { key: "ArrowRight" });
  expect(button("배치한 빈백").parentElement?.style.left).toBe(targetX + 3 + "px");
  click("빼기");
  fireEvent.click(screen.getByRole("link", { name: "취소" }));
  await screen.findByRole("link", { name: "꾸미기" });
  expect(button("배치한 빈백").parentElement?.style.left).toBe(targetX + "px");
  router.dispose();
});

it("게임에서 돌아오면 저장하지 않은 옷과 선택 탭을 복원한다", async () => {
  const router = await openEditor();
  click("포포 옷장");
  click("액세서리");
  click("갓");
  click("노리개");
  click("게임하러 가기");
  await waitFor(() => expect(router.state.location.state?.discoveryOrigin?.path).toBe(paths.customize));
  await act(() => router.navigate(-1));
  expect((await screen.findByRole("button", {name:"갓"})).getAttribute("aria-pressed")).toBe("true");
  expect(load().equipped).not.toContain("갓");
});

it("포포의 여덟 방향과 착용 상태는 함께 저장되고, 잠긴 옷은 착용되지 않는다", async () => {
  const router = await openEditor();
  click("포포 옷장");
  click("액세서리");
  click("노리개");
  expect(screen.getByText("별 4개를 모으면 열려요.")).toBeTruthy();
  expect(screen.queryByRole("button", {name:"되돌리기"})).toBeNull();
  click("목록으로");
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
  await screen.findByRole("link", { name: "꾸미기" });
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
