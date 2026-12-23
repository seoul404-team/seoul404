// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";
import { mockLocation } from "./mockLocation";
import { areas, places } from "../src/features/places";
import { hasMapPoint, mapPoint } from "../src/features/discover/data/map";

HTMLElement.prototype.scrollTo = () => {};
const key = "seoul404:local-v8:1";
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
  mockLocation();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

async function visit(url: string) {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [url] });
  await waitFor(() => expect(router.state.initialized).toBe(true));
  render(<RouterProvider router={router} />);
  return router;
}

it("위치 추적은 동의 후에만 시작하며 잠긴 장소의 이름을 숨긴다", async () => {
  const router = await visit(paths.discover);
  const head = screen.getByRole("button", { name: "내 위치" });
  const pin = head.querySelector<HTMLElement>('.line-icon[data-icon="locate-fixed"]');
  expect(pin?.style.backgroundImage).toContain("data:image/svg+xml");
  fireEvent.click(head);
  fireEvent.click(await screen.findByText("이 화면에서 위치 따라가기"));
  expect(await screen.findByLabelText("포포 · 내 위치")).toBeTruthy();
  expect(router.state.location.pathname).toBe(paths.discover);
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  fireEvent.click(await screen.findByLabelText("망원동 동네 보기"));
  await screen.findByRole("heading", { name: "망원동" });
  expect(router.state.location.pathname).toBe("/discover/districts/mangwon");
  await act(() => router.navigate(-1));
  expect(within(screen.getByLabelText("지도 영역")).getAllByLabelText(/숨은 명소 ·/)).toHaveLength(3);
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  fireEvent.click(screen.getByLabelText("을지로 동네 보기"));
  fireEvent.click(await screen.findByText(/전자상가 꼭대기/));
  await screen.findByText("잠금 해제 방법 보기");
  expect(screen.queryByText("세운옥상")).toBeNull();
  expect(router.state.location).toMatchObject({ pathname: "/places/euljiro-28", search: "" });
  router.dispose();
});

it("서울 지도에서 이동과 확대, 내 위치 복귀, 필터와 목록 전환을 지원한다", async () => {
  const router = await visit(paths.discover);
  const grid = screen.getByLabelText("지도 영역");
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  const districts = screen.getAllByRole("link", { name: /동네 보기$/ });
  expect(districts.map((link) => link.getAttribute("href")).sort()).toEqual(
    areas.map((area) => "/discover/districts/" + area).sort(),
  );
  const map = screen.getByLabelText("서울 발견 지도");
  fireEvent.click(screen.getByLabelText("검색 닫기"));
  fireEvent.doubleClick(grid);
  fireEvent.keyDown(grid, { key: "ArrowRight" });
  expect(map.style.getPropertyValue("--zoom")).toBe("1.5");
  expect(map.style.getPropertyValue("--offset-x")).toBe("-10%");
  fireEvent.click(screen.getByLabelText("내 위치"));
  fireEvent.click(await screen.findByText("이 화면에서 위치 따라가기"));
  await screen.findByLabelText("포포 · 내 위치");
  fireEvent.click(screen.getByLabelText("내 위치"));
  const restored = await screen.findByLabelText("서울 발견 지도");
  expect(restored.style.getPropertyValue("--zoom")).toBe("1");
  expect(restored.style.getPropertyValue("--offset-x")).toBe("0%");
  const filters = within(screen.getByLabelText("장소 필터"));
  expect(filters.getAllByRole("button").map((b) => b.textContent)).toEqual([
    "전체",
    "저장한 곳",
    "먹거리",
    "카페/바",
    "볼거리",
    "산책",
    "숨은 명소",
  ]);
  fireEvent.click(filters.getByRole("button", { name: "먹거리" }));
  await filters.findByRole("button", { name: "먹거리", pressed: true });
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  fireEvent.click(screen.getByLabelText("목록으로 보기"));
  await screen.findByText("훈훈호떡");
  expect(screen.queryByText("N서울타워")).toBeNull();
  expect(router.state.location).toMatchObject({
    pathname: paths.placeList,
    state: { filter: "먹거리" },
    search: "",
  });
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByRole("button", { name: "먹거리", pressed: true });
  router.dispose();
});

it("접힌 시트를 열고 코스로 이동한 뒤 돌아와 지도를 누르면 다시 닫힌다", async () => {
  const router = await visit(paths.discover);
  const handle = screen.getByRole("button", { name: "이런 곳 어때요?" });
  expect(handle.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByText("망원동 반나절 코스")).toBeNull();
  fireEvent.click(handle);
  fireEvent.click(await screen.findByText("망원동 반나절 코스"));
  await screen.findByText("망리단길");
  expect(router.state.location.pathname).toBe("/discover/courses/mangwon");
  await act(() => router.navigate(-1));
  await screen.findByText("비 오는 날 가기 좋은 곳");
  fireEvent.click(screen.getByLabelText("지도 영역"));
  await screen.findByRole("button", { name: "이런 곳 어때요?", expanded: false });
  expect(screen.queryByText("망원시장")).toBeNull();
  router.dispose();
});

it("각 동네의 장소 좌표가 서로 겹치지 않는다", () => {
  for (const area of areas) {
    const all = places.filter((p) => p.area === area && hasMapPoint(p.id));
    const slots = all.map((p) => mapPoint(p.id));
    expect(new Set(slots.map((slot) => slot!.join())).size).toBe(all.length);
  }
});

it("승차권 검색과 기록 삭제는 게임 카드 수 및 기존 저장 데이터를 변경하지 않는다", async () => {
  localStorage.setItem(key, JSON.stringify({ gift: true, onboarded: true, saved: ["tower"] }));
  const router = await visit(paths.collection);
  expect(screen.getByText("0 / 32")).toBeTruthy();
  fireEvent.click(screen.getByText("무엇을 찾고 있냥?"));
  const input = await screen.findByRole("searchbox");
  fireEvent.change(input, { target: { value: "승차권" } });
  fireEvent.click(screen.getByText("서울행 승차권"));
  expect(screen.getByRole("dialog", { name: "서울행 승차권" })).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)!).recentSearches).toEqual(["승차권"]);
  cleanup();
  router.dispose();
  vi.resetModules();
  const reopened = await visit(paths.search);
  fireEvent.click(screen.getByText("기록 지우기"));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({
    recentSearches: [],
    gift: true,
    saved: ["tower"],
  });
  reopened.dispose();
});

it("빈 회로에서 잠긴 동네를 요청해도 게임을 노출하지 않고 안내한다", async () => {
  const router = await visit(paths.recovery);
  expect(screen.getByText("0%")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("성수 게임 0 / 3"));
  expect((await screen.findByRole("status")).textContent).toContain("1-1 끝없는 남산");
  expect(screen.queryByText("4-1 서울숲 따릉이")).toBeNull();
  expect(router.state.location).toMatchObject({ pathname: paths.gameList, state: { chapter: 4 } });
  router.dispose();
});

it("단일 지도에서 장소를 열고 정보와 저장 상태를 공유한다", async () => {
  const router = await visit(paths.discover);
  expect(screen.queryByLabelText("남산 둘러보기")).toBeNull();
  expect(screen.getAllByRole("main")).toHaveLength(1);
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  fireEvent.click(await screen.findByText("N서울타워"));
  fireEvent.click(await screen.findByText("저장하기"));
  expect(router.state.location).toMatchObject({ pathname: "/places/tower", search: "" });
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByRole("heading", { name: "N서울타워" });
  expect(router.state.location.pathname).toBe(href.placeMap("tower"));
  fireEvent.click(screen.getByText("정보 보기"));
  expect(await screen.findByRole("button", { name: "저장 취소" })).toBeTruthy();
  await act(() => router.navigate(paths.saved));
  expect(screen.getByText("N서울타워")).toBeTruthy();
  router.dispose();
});

it("보류된 훈훈호떡은 기본 추천과 핀에서 빼고 원본과 획득 카드는 유지한다", async () => {
  localStorage.setItem(
    key,
    JSON.stringify({
      onboarded: true,
      viewedChapters: [1],
      best: { "1-1": 1, "1-2": 1, "1-3": 1, "1-4": 1, "2-1": 1 },
    }),
  );
  const router = await visit(paths.discover);
  expect(within(screen.getByLabelText("지도 영역")).queryByRole("link", { name: "훈훈호떡" })).toBeNull();
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  await screen.findByText("우이락 망원본점");
  expect(screen.queryByText("훈훈호떡")).toBeNull();
  fireEvent.click(screen.getByText("목록으로 보기"));
  fireEvent.click(await screen.findByText("훈훈호떡"));
  fireEvent.click(await screen.findByRole("button", { name: /같이 받은 물건 카드/ }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
  expect(router.state.location).toMatchObject({ pathname: "/places/hotteok", search: "" });
  router.dispose();
});

it("강변의 잠긴 벤치는 게임으로, 망원시장은 장소 요약과 동네 지도로 이어진다", async () => {
  const router = await visit(paths.discover);
  expect(within(screen.getByLabelText("지도 영역")).getAllByLabelText(/숨은 명소 ·/)).toHaveLength(3);
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  fireEvent.click(screen.getByLabelText("망원동 동네 보기"));
  fireEvent.click(await screen.findByText(/옛사람들이 강을 바라보던/));
  const open = await screen.findByText("잠금 해제 방법 보기");
  expect(open.getAttribute("href")).toBe(paths.exploration);
  expect(
    within(
      screen.getByRole("heading", { name: /옛사람들이 강을 바라보던/ }).closest("section")!,
    ).getByText(/2-2 한강 라면을 깨면/),
  ).toBeTruthy();
  fireEvent.click(open);
  expect((await screen.findByRole("status")).textContent).toContain("1-1 끝없는 남산");
  expect(screen.queryByTitle(/미니게임/)).toBeNull();
  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  await act(() => router.navigate(-1));
  fireEvent.click(screen.getByText("이런 곳 어때요?"));
  fireEvent.click(await screen.findByText("망원시장"));
  await screen.findByText("10:00–21:00 · 점포별 상이");
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByRole("heading", { name: "망원시장" });
  expect(router.state.location.pathname).toBe(href.placeMap("market"));
  router.dispose();
});

it("동네 지도에서는 해금한 장소만 개별 핀으로 표시하고 발견 검색에서 모든 동네로 연결한다", async () => {
  const router = await visit(paths.discover);
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  expect(screen.getAllByRole("link", { name: /동네 보기$/ })).toHaveLength(areas.length);
  await act(() => router.navigate(href.districtMap("mangwon")));
  const grid = () => within(screen.getByLabelText("지도 영역"));
  expect(grid().queryByRole("link", { name: "망원정" })).toBeNull();
  expect(grid().queryByRole("link", { name: "서울함공원" })).toBeNull();
  const { finish, finishComic } = await import("../src/features/progress");
  const { games } = await import("../src/features/games");
  act(() => {
    for (const g of games.filter((g) => g.chapter === 1))
      finish(g, g.code, { stars: 1, score: 500, unit: "점" });
    finishComic(1);
    for (const g of games.filter((g) => ["2-1", "2-2"].includes(g.code)))
      finish(g, g.code, { stars: 1, score: 500, unit: "점" });
  });
  expect(grid().getByRole("link", { name: "망원정" }).getAttribute("href")).toBe("/places/riverside");
  expect(grid().queryByRole("link", { name: "서울함공원" })).toBeNull();
  await act(() => router.navigate(paths.discover));
  fireEvent.focus(screen.getByLabelText("장소 검색"));
  expect(screen.getAllByRole("link", { name: /동네 보기$/ })).toHaveLength(areas.length);
  router.dispose();
});

it("목멱산방 사진이 늦어도 빈 이미지나 태그가 씌워진 화살표를 표시하지 않는다", async () => {
  const photos = await import("../src/features/places/data/photos");
  let finish!: (photo: Blob) => void;
  const pending = new Promise<Blob>(resolve => { finish = resolve; });
  const request = vi.spyOn(photos, "getPlacePhoto").mockReturnValue(pending);
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = () => "blob:mokmyeok";
    static revokeObjectURL = vi.fn();
  });
  const router = await visit(paths.discover);
  try {
    const map = within(screen.getByLabelText("지도 영역"));
    const locked = map.getAllByLabelText(/숨은 명소 ·/)[0];
    fireEvent.focus(locked);
    expect(locked.querySelectorAll("img")).toHaveLength(1);
    expect(locked.querySelector(".sm-focus")).toBeNull();
    expect(request).not.toHaveBeenCalled();
    const pin = map.getByLabelText("목멱산방");
    fireEvent.focus(pin);
    expect(request).toHaveBeenCalledWith("mokmyeok");
    fireEvent.click(pin);
    const card = within(await screen.findByLabelText("장소 요약"));
    const gallery = card.getByLabelText("장소 이미지");
    const arrow = card.getByRole("button", { name: "목멱산방" }).querySelector('[data-icon="chevron-right"]');
    expect(map.getByText("남산골한옥마을").hasAttribute("data-above")).toBe(true);
    expect(arrow).toBeTruthy();
    expect(arrow?.parentElement?.nextElementSibling?.textContent).toBe("먹거리");
    expect(gallery.querySelector("img:not([src])")).toBeNull();
    expect(gallery.querySelector(".sm-photo-pending")).toBeTruthy();
    await act(async () => finish(new Blob(["photo"], { type: "image/webp" })));
    expect(card.getByAltText("목멱산방 사진").getAttribute("src")).toBe("blob:mokmyeok");
    expect(gallery.querySelector(".sm-photo-pending")).toBeNull();
  } finally {
    request.mockRestore();
    router.dispose();
  }
});

it("핀 카드에서 그룹을 만들고 이동한 뒤 저장한 곳을 그룹별로 확인하고 취소한다", async () => {
  const router = await visit(paths.discover);
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  fireEvent.click(button("N서울타워"));
  const card = within(await screen.findByLabelText("장소 요약"));
  expect(card.getByText("10:00에 열어요")).toBeTruthy();
  fireEvent.click(card.getByText("저장"));
  fireEvent.click(button("새 그룹 추가"));
  const shapes = within(screen.getByLabelText("찜 모양"));
  expect(shapes.getAllByRole("button")).toHaveLength(5);
  expect((button("완료") as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("그룹 이름"), { target: { value: "맛집" } });
  expect(screen.getByRole("alert").textContent).toContain("같은 이름");
  fireEvent.change(screen.getByLabelText("그룹 이름"), { target: { value: "야경" } });
  fireEvent.change(screen.getByLabelText("메모"), { target: { value: "저녁에 가기" } });
  fireEvent.click(shapes.getByRole("button", { name: "하트" }));
  fireEvent.click(button("완료"));
  const stored = JSON.parse(localStorage.getItem(key)!);
  expect(stored.saveGroups[0]).toMatchObject({ name: "야경", memo: "저녁에 가기", shape: "heart" });
  expect(stored.savedIn.tower).toBe(stored.saveGroups[0].id);
  const pin = within(screen.getByLabelText("지도 영역")).getByLabelText("N서울타워");
  const { mapIcon } = await import("../src/features/discover/ui/mapArt");
  expect(mapIcon("heart")).toMatch(/^data:image\/svg/);
  expect(pin.querySelector(".sm-shape")?.getAttribute("src")).toBe(mapIcon("heart"));
  expect(pin.querySelector(".sm-focus")).toBeTruthy();
  fireEvent.click(button("그룹 바꾸기"));
  fireEvent.click(button(/맛집 0곳/));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ saved: ["tower"], savedIn: { tower: "food" } });
  expect(pin.querySelector(".sm-shape")?.getAttribute("src")).toBe(mapIcon("fish"));
  fireEvent.click(button("닫기"));
  fireEvent.click(button("저장한 곳"));
  const groups = within(await screen.findByLabelText("저장 그룹"));
  fireEvent.click(groups.getByText("야경"));
  expect(await screen.findByText("아직 저장한 곳이 없어요")).toBeTruthy();
  fireEvent.click(groups.getByText("맛집"));
  fireEvent.click(await screen.findByRole("button", { name: /N서울타워 볼거리/ }));
  fireEvent.click(await screen.findByText("저장됨"));
  fireEvent.click(button("저장 취소"));
  expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ saved: [], savedIn: {} });
  router.dispose();
});

it("요약을 위로 밀면 상세가 열리고 제목을 아래로 내리면 지도만 남는다", async () => {
  const router = await visit(paths.discover);
  const drag = (element: HTMLElement, from: number, to: number) => {
    element.closest<HTMLElement>("[data-sheet-grip]")!.setPointerCapture = vi.fn();
    const init = { button: 0, isPrimary: true, pointerId: 12, clientX: 145 };
    fireEvent.pointerDown(element, { ...init, clientY: from });
    fireEvent.pointerMove(element, { ...init, clientY: to });
    fireEvent.pointerUp(element, { ...init, clientY: to });
  };
  fireEvent.click(screen.getByLabelText("N서울타워"));
  drag(await screen.findByText("10:00에 열어요"), 670, 450);
  const detail = within(await screen.findByLabelText("장소 상세"));
  expect(detail.getByText("가는 법")).toBeTruthy();
  expect(detail.queryByText("대표 가격")).toBeNull();
  drag(detail.getByRole("heading", { name: "N서울타워" }), 140, 360);
  await screen.findByText("이런 곳 어때요?");
  expect(screen.queryByLabelText("장소 상세")).toBeNull();
  expect(router.state.location.pathname).toBe(paths.discover);
  router.dispose();
});

it("기기 위치를 따라가다가 지도를 옮기면 추적을 해제하고 좌표를 남기지 않는다", async () => {
  const router = await visit(paths.discover);
  const watch = vi.mocked(navigator.geolocation.watchPosition);
  const clear = vi.mocked(navigator.geolocation.clearWatch);
  fireEvent.click(screen.getByLabelText("내 위치"));
  expect(watch).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByText("이 화면에서 위치 따라가기"));
  await screen.findByText("같이 걷자냥!");
  expect(watch).toHaveBeenCalledOnce();
  const move = watch.mock.calls[0][0];
  const sample = { coords: { latitude: 37.540123, longitude: 126.981121, accuracy: 13 } } as GeolocationPosition;
  act(() => move(sample));
  expect(screen.getByText(/약 13m/)).toBeTruthy();
  expect(clear).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByLabelText("OpenStreetMap 지도 영역"), { key: "ArrowLeft" });
  expect(clear).toHaveBeenCalledWith(42);
  expect(screen.queryByText("같이 걷자냥!")).toBeNull();
  expect(JSON.stringify([localStorage, router.state.location])).not.toMatch(/37\.540123|126\.981121/);
  router.dispose();
});

it("열린 숨은 명소는 선택과 저장 후에도 네모 하나만 남고 요약에는 같은 위치에 분류가 나온다", async () => {
  localStorage.setItem(key, JSON.stringify({
    onboarded: true, best: { "1-1": 3, "1-2": 3 }, saved: ["jamdubong"],
  }));
  const router = await visit(paths.discover);
  const map = within(screen.getByLabelText("지도 영역"));
  for (const [name, category] of [
    ["일미집", "먹거리"], ["다산성곽길", "산책"], ["잠두봉 포토아일랜드", "볼거리"], ["남산케이블카", "볼거리"],
  ]) {
    const pin = map.getByLabelText(name);
    const secret = pin.querySelector(".sm-secret");
    fireEvent.click(pin);
    const card = within(await screen.findByLabelText("장소 요약"));
    const title = card.getByRole("button", { name });
    expect(title.nextElementSibling?.tagName).toBe("SMALL");
    expect(title.nextElementSibling?.textContent).toBe(category);
    expect(card.queryByText("숨은 명소")).toBeNull();
    expect(card.getByLabelText("장소 이미지").firstElementChild?.tagName).toBe("BUTTON");
    expect(card.getByRole("button", { name: "공유" })).toBeTruthy();
    expect(pin.querySelectorAll(".sm-focus, .sm-secret")).toHaveLength(1);
    expect(!!pin.querySelector(".sm-focus")).toBe(name === "남산케이블카");
    if (name !== "남산케이블카") {
      expect(pin.querySelector(".sm-secret")).toBe(secret);
      expect(pin.querySelectorAll("[data-art]")).toHaveLength(1);
      expect(screen.getByLabelText("지도 영역").querySelector("[data-above]")).toBeNull();
    }
    if (name === "잠두봉 포토아일랜드") {
      expect(pin.querySelector(".sm-saved-badge")).toBeTruthy();
      fireEvent.click(title);
      const detail = within(await screen.findByLabelText("장소 상세"));
      const heading = detail.getByRole("heading", { name });
      expect(heading.nextElementSibling?.tagName).toBe("SMALL");
      expect(heading.nextElementSibling?.textContent).toBe(category);
      expect(detail.queryByText("숨은 명소")).toBeNull();
      expect(detail.getByText(/노을 질 때/).querySelector(".sm-peek")).toBeTruthy();
      expect(detail.getByLabelText("장소 이미지").firstElementChild?.children).toHaveLength(1);
      expect(pin.querySelector(".sm-focus")).toBeNull();
    }
    fireEvent.click(screen.getByLabelText("닫기"));
    await screen.findByLabelText("추천 장소");
  }
  await act(() => router.navigate(paths.discover, { state: { focus: "jamdubong", reveal: true } }));
  const found = within(screen.getByLabelText("새로 열린 명소"));
  expect(found.getByText("볼거리").tagName).toBe("SMALL");
  expect(found.queryByText("숨은 명소")).toBeNull();
  expect(found.getByText("찾았다냥!")).toBeTruthy();
  expect(map.getByLabelText("잠두봉 포토아일랜드").querySelector(".sm-mask")).toBeTruthy();
  router.dispose();
});

it("첫 선택 때 지도 핀과 버튼은 모두 앱에 포함된 리소스로 그린다", async () => {
  const router = await visit(paths.discover);
  const map = screen.getByLabelText("서울 발견 지도");
  const pin = within(map).getByLabelText("N서울타워");
  fireEvent.click(pin);
  const card = await screen.findByLabelText("장소 요약");
  expect(pin.querySelector<HTMLElement>(".sm-focus")?.style.backgroundImage).toContain("data:image/svg+xml");
  expect(pin.querySelector(".sm-focus-tower")?.getAttribute("src")).toMatch(/^data:image\/svg/);
  const icons = map.querySelectorAll(".sm-pin img, .sm-popo, .sm-close img, .sm-card footer img");
  expect(icons.length).toBeGreaterThan(10);
  for (const img of icons) expect(img.getAttribute("src")).toMatch(/^data:image\//);
  expect(card.querySelector(".sm-close img")).toBeTruthy();
  router.dispose();
});
