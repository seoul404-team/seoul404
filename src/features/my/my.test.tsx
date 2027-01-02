// @vitest-environment jsdom
import "../../../tests/explorationSession";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";
import { useGameStore } from "../progress";
import { popoColors, popoTheme } from "../../shared/assets/popo";
import { myRoutes } from "./routes";

afterEach(cleanup);

it("새 여권은 스탬프와 저장한 곳이 없고 현재 목록에 있는 장소만 한 번씩 센다", () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  const { result } = renderHook(useGameStore);
  render(<RouterProvider router={router} />);
  expect(screen.getAllByRole("img", { name: "미획득" })).toHaveLength(5);
  expect(screen.getByText("0곳")).toBeTruthy();
  expect(screen.getByText("미설정")).toBeTruthy();
  expect(screen.queryByText("No. 404-0001")).toBeNull();
  act(() => result.current.update({ saved: ["tower", "tower", "unknown"] }));
  expect(screen.getByText("1곳")).toBeTruthy();
  act(() => result.current.update({ saved: [] }));
  router.dispose();
});

it("내 위치 안내 생략은 다른 화면으로 가지 않고 바로 켜고 끄며, 쓸 수 없는 계정 연결은 보이지 않는다", () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  const { result } = renderHook(useGameStore);
  render(<RouterProvider router={router} />);
  const before = result.current.state.location;
  fireEvent.click(screen.getByRole("switch", { name: "내 위치 안내 생략" }));
  expect(result.current.state.location).toBe(!before);
  expect(router.state.location.pathname).toBe("/my");
  fireEvent.click(screen.getByRole("switch", { name: "내 위치 안내 생략" }));
  expect(result.current.state.location).toBe(before);
  expect(screen.queryByText("계정 연결")).toBeNull();
  router.dispose();
});

it("스탬프를 누르면 여권을 펼치고, 닫기나 Esc로 닫으면 마이에 남는다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  render(<RouterProvider router={router} />);
  const stamps = screen.getByRole("button", { name: /망원동/ });
  fireEvent.click(stamps);
  const passport = await screen.findByRole("dialog", { name: "포포 여권, 스탬프 0개" });
  fireEvent.click(screen.getByRole("img", { name: "포포 여권, 스탬프 0개" }));
  expect(screen.getByRole("dialog")).toBe(passport);
  expect(screen.getByRole("status").textContent).toBe("망원동 게임 0 / 3동네 게임을 다 깨면 스탬프가 찍혀요");
  fireEvent.click(screen.getByRole("button", { name: "을지로 · 미획득" }));
  expect(screen.getByRole("status").textContent).toContain("을지로 게임 0 / 4");
  expect(screen.getByRole("button", { name: "을지로 · 미획득" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("dialog")).toBe(passport);
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  fireEvent.click(stamps);
  fireEvent.keyDown(await screen.findByRole("dialog"), { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(router.state.location.pathname).toBe("/my");
  router.dispose();
});

it("프로필과 국적을 저장하고 내 여권에 반영한다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  render(<RouterProvider router={router} />);
  const { result } = renderHook(useGameStore);
  fireEvent.click(screen.getByText(result.current.state.nickname));
  const name = await screen.findByLabelText("이름");
  fireEvent.change(name, { target: { value: "포포" } });
  fireEvent.click(screen.getByLabelText("보라"));
  fireEvent.click(screen.getByText("저장"));
  const pass = (await screen.findByText("포포")).closest("a");
  expect(pass?.querySelector(".pr-color-edit")).toBeTruthy();
  expect(pass?.style.getPropertyValue("--popo-accent")).toBe(popoColors[4].chip);
  expect(pass?.style.getPropertyValue("--popo-pencil")).toBe("#ffffff");
  fireEvent.click(screen.getByText("국적"));
  fireEvent.change(await screen.findByRole("searchbox"), { target: { value: "미국" } });
  fireEvent.click(screen.getByText("미국"));
  fireEvent.click(screen.getByText("저장"));
  expect(await screen.findByText("미국")).toBeTruthy();
  expect(router.state.location.pathname).toBe("/my");
  expect(router.state.location.search).toBe("");
  router.dispose();
});

it("배경과 서울 착륙일을 저장하면 MY 카드에 반영하고 저장 전에는 바꾸지 않는다", async () => {
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ nickname: "포포", background: undefined, trip: { start: "2020-01-01", end: "2020-01-05" } }));
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/profile"] });
  const { container } = render(<RouterProvider router={router} />);
  const date = await screen.findByLabelText("서울 착륙일");
  expect(date.textContent).toContain("2020.01.01");
  fireEvent.click(date);
  fireEvent.click(screen.getByLabelText("다음 달"));
  fireEvent.click(screen.getByLabelText("2020-02-03"));
  fireEvent.click(screen.getByText("완료"));
  expect(date.textContent).toContain("2020.02.03");
  fireEvent.click(screen.getByLabelText("배경 바꾸기"));
  expect(container.querySelectorAll(".pr-backgrounds button")).toHaveLength(10);
  fireEvent.click(screen.getByLabelText("라임 배경"));
  expect(screen.getByLabelText("라임 배경").getAttribute("aria-pressed")).toBe("true");
  // 읽을 수 없는 파일은 안내만 하고 고른 배경을 유지한다.
  fireEvent.change(screen.getByLabelText("내 사진"), { target: { files: [new File(["x"], "x.jpg")] } });
  expect(await screen.findByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByText("완료"));
  expect(container.querySelector("dialog")).toBeNull();
  expect(result.current.state.background).toBeUndefined();
  fireEvent.click(screen.getByText("저장"));
  expect(await screen.findByText("착륙일자 2020.02.03")).toBeTruthy();
  expect(screen.getByText(/^D\+\d+$/)).toBeTruthy();
  expect(container.querySelector<HTMLElement>(".pr-pass .pr-avatar")?.style.background).toBe("rgb(212, 252, 79)");
  expect(result.current.state).toMatchObject({ background: "lime", trip: { start: "2020-02-03", end: "" } });
  act(() => result.current.update({ background: undefined, trip: undefined }));
  expect(screen.getByText("착륙일을 정해주세요")).toBeTruthy();
  expect(screen.queryByText(/^D[+-]/)).toBeNull();
  router.dispose();
});

it("긴급 연락처 직행 시 MY 원화를 외부 요청 없이 표시하고 닫으면 MY로 돌아간다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/emergency"] });
  const { container } = render(<RouterProvider router={router} />);
  expect(screen.getByRole("heading", { name: "긴급 연락처" })).toBeTruthy();
  expect(screen.getByRole("region", { name: "긴급 신고" }).textContent).toBe("긴급 신고112경찰 신고 · 통역 지원119화재 · 구조 · 구급 · 통역 지원");
  expect(screen.getByRole("region", { name: "생활·관광 상담" }).textContent).toBe("생활·관광 상담1330관광 안내 · 여행 통역1345외국인 상담 · 체류 · 비자");
  for (const number of ["112", "119", "1330", "1345"]) {
    const link = screen.getByRole("link", { name: new RegExp("전화 앱 열기 · " + number + " ·") });
    expect(link.getAttribute("href")).toBe("tel:" + number);
    expect(link.closest(".pr-number")?.querySelector("strong")?.textContent).toBe(number);
  }
  expect(screen.queryByText(/시안용 예시/)).toBeNull();
  const art = container.querySelectorAll(".pr-my img");
  expect(art).toHaveLength(6);
  const lines = [...container.querySelectorAll<HTMLElement>(".pr-options .line-icon:first-child")];
  expect(lines.map((icon) => icon.dataset.icon)).toEqual(["paw", "star", "user", "flag", "globe", "volume", "map-pin"]);
  for (const icon of lines) {
    expect(icon.style.width).toBe("20px");
    expect(icon.style.maskImage).toMatch(/^url\("data:image\//);
  }
  expect(container.querySelector(".pr-my > header a")).toBeNull();
  expect(container.querySelector(".pr-pass .pr-color-edit")?.closest("a")?.getAttribute("href")).toBe("/my/profile");
  for (const image of art) expect(image.getAttribute("src")).toMatch(/^data:image\//);
  const handle = screen.getByRole("button", { name: "긴급 연락처 닫기" });
  expect(handle.closest("dialog")).toBeTruthy();
  fireEvent.click(handle);
  await screen.findByRole("link", { name: /긴급 연락처/ });
  expect(router.state.historyAction).toBe("REPLACE");
  expect(router.state.location.pathname).toBe("/my");
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: /긴급 연락처/ }));
  await screen.findByRole("heading", { name: "긴급 연락처" });
  fireEvent.click(screen.getByRole("dialog", { name: "긴급 연락처" }));
  await screen.findByRole("link", { name: /긴급 연락처/ });
  expect(router.state.location.pathname).toBe("/my");
  router.dispose();
});

it("긴급 연락처에서 Esc를 누르면 패널만 닫고 마이로 돌아간다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  const myEntry = router.state.location.key;
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByRole("link", { name: /긴급 연락처/ }));
  const handle = await screen.findByRole("button", { name: "긴급 연락처 닫기" });
  fireEvent.keyDown(handle, { key: "Escape" });
  await screen.findByRole("link", { name: /긴급 연락처/ });
  expect(router.state.historyAction).toBe("POP");
  expect(router.state.location.key).toBe(myEntry);
  expect(router.state.location.pathname).toBe("/my");
  expect(screen.queryByRole("dialog")).toBeNull();
  router.dispose();
});

it.each([
  ["한국어", "마이", "국적", "미국", "저장"],
  ["English", "My page", "Nationality", "United States", "Save"],
  ["日本語", "マイページ", "国籍", "アメリカ合衆国", "保存"],
  ["中文", "我的", "国籍", "美国", "保存"],
])("%s 표시와 국적 검색은 저장된 국가 키와 별개다", async (language, heading, country, name, save) => {
  const { result } = renderHook(useGameStore);
  const previous = result.current.state;
  act(() => result.current.update({ language, country: "" }));
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  render(<RouterProvider router={router} />);
  try {
    expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
    fireEvent.click(screen.getByText(country));
    fireEvent.change(await screen.findByRole("searchbox"), { target: { value: name.toLowerCase() } });
    fireEvent.click(screen.getByRole("button", { name }));
    fireEvent.click(screen.getByText(save));
    expect(await screen.findByText(name)).toBeTruthy();
    expect(result.current.state.country).toBe("미국");
    expect(result.current.state.nickname).toBe(previous.nickname);
  } finally {
    router.dispose();
    act(() => result.current.update({ language: previous.language, country: previous.country }));
  }
});

it("포포 연필은 밝은 라임과 민트에서만 검정이고 나머지는 흰색이다", () => {
  popoColors.forEach(({ name }, index) => {
    expect(popoTheme(index)["--popo-pencil"]).toBe(["라임", "민트"].includes(name) ? "#000000" : "#ffffff");
  });
});

it("자동 닉네임을 그대로 저장하면 언어 변경 후에도 같은 조합으로 번역한다", async () => {
  const { result } = renderHook(useGameStore);
  const previous = result.current.state;
  const nickname = "호떡 뒤집는 서울고양이";
  act(() => result.current.update({ nickname, nicknameEdited: false, language: "English" }));
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/profile"] });
  render(<RouterProvider router={router} />);
  try {
    expect(await screen.findByDisplayValue("Hotteok-flipping Seoul Cat")).toBeTruthy();
    fireEvent.click(screen.getByText("Save"));
    expect(await screen.findByText("Hotteok-flipping Seoul Cat")).toBeTruthy();
    expect(result.current.state).toMatchObject({ nickname, nicknameEdited: false });
    act(() => result.current.update({ language: "日本語" }));
    expect(screen.getByText("ホットクを焼くソウル猫")).toBeTruthy();
    act(() => result.current.update({ language: "中文" }));
    expect(screen.getByText("翻烤糖饼的首尔猫")).toBeTruthy();
  } finally {
    router.dispose();
    act(() => result.current.update(previous));
  }
});

it("프로필 이름을 편집하는 동안 다른 탭이 바꾼 색을 보존한다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/profile"] });
  render(<RouterProvider router={router} />);
  const { result } = renderHook(useGameStore);
  fireEvent.change(await screen.findByLabelText("이름"), { target: { value: "내가 바꾼 이름" } });
  const key = "seoul404:local-v9:1";
  const color = (result.current.state.color + 1) % 5;
  localStorage.setItem(key, JSON.stringify({ ...result.current.state, color }));
  fireEvent.click(screen.getByText("저장"));
  expect(result.current.state).toMatchObject({ nickname: "내가 바꾼 이름", color });
  router.dispose();
});

it("강조색 위 글자는 어떤 포포를 골라도 읽을 수 있다", () => {
  const light = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a: string, b: string) => {
    const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
  };
  for (const { mark, marked, glow, onGlow, soft } of popoColors) {
    expect(ratio(mark, marked)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(glow, onGlow)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(soft, "#1c1c1e")).toBeGreaterThanOrEqual(4.5);
    // 어두운 카드 위에서도 강조 도형이 보인다.
    expect(ratio(glow, "#1c1c1e")).toBeGreaterThanOrEqual(3);
  }
});

it("여권 속 받은 스탬프를 누르면 뒤집혀 다 깬 날이 나오고, 날짜가 없으면 입국일이 보인다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  const { result } = renderHook(useGameStore);
  const best = Object.fromEntries(["1-1", "1-2", "1-3", "2-1", "2-2", "2-3"].map((code) => [code, 2]));
  act(() => result.current.update({ best, stampDays: { 1: "2026-12-16" }, trip: { start: "2026-12-08", end: "" } }));
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByRole("button", { name: /남산/ }));
  const namsan = await screen.findByRole("button", { name: "남산 · 획득 · 2026.12.16" });
  expect(namsan.textContent).toBe("남산2026.12.16");
  expect(namsan.dataset.flipped).toBeUndefined();
  fireEvent.click(namsan);
  expect(namsan.dataset.flipped).toBe("true");
  const mangwon = screen.getByRole("button", { name: "망원동 · 획득 · 2026.12.08" });
  fireEvent.click(mangwon);
  expect(namsan.dataset.flipped).toBe("true");
  expect(mangwon.dataset.flipped).toBe("true");
  fireEvent.click(namsan);
  expect(namsan.dataset.flipped).toBeUndefined();
  expect(mangwon.dataset.flipped).toBe("true");
  expect(mangwon.textContent).toBe("망원동2026.12.08");
  expect(screen.getByRole("status").textContent).toBe("");
  act(() => result.current.update({ best: {}, stampDays: undefined, trip: undefined }));
  router.dispose();
});

it("계정 관리에서 간편 로그인을 연결하고, 로그아웃하면 로그인 표시만 지운다", async () => {
  const { result } = renderHook(useGameStore);
  const previous = result.current.state;
  act(() => result.current.update({ linked: "" }));
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  render(<RouterProvider router={router} />);
  try {
    fireEvent.click(screen.getByRole("link", { name: /계정 관리.*게스트/ }));
    await screen.findByRole("heading", { name: "계정 관리" });
    expect(screen.getByText("게스트")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "로그아웃" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "간편 로그인 연결" }));
    fireEvent.click(screen.getByRole("button", { name: "카카오" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("카카오")).toBeTruthy();
    const { best, nickname } = result.current.state;
    fireEvent.click(screen.getByRole("button", { name: "로그아웃" }));
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(result.current.state.linked).toBe("Kakao");
    fireEvent.click(screen.getByRole("button", { name: "로그아웃" }));
    fireEvent.click(screen.getAllByRole("button", { name: "로그아웃" }).at(-1)!);
    expect(result.current.state).toMatchObject({ linked: "", best, nickname });
  } finally {
    router.dispose();
    act(() => result.current.update({ linked: previous.linked }));
  }
});

it("주사위로 뽑은 이름은 저장해야 바뀌고, 언어를 바꾸면 함께 번역된다", async () => {
  const { result } = renderHook(useGameStore);
  const previous = result.current.state;
  act(() => result.current.update({ nickname: "포포", nicknameEdited: true, language: "English" }));
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/profile"] });
  render(<RouterProvider router={router} />);
  const random = vi.spyOn(Math, "random").mockReturnValue(0);
  try {
    fireEvent.click(await screen.findByRole("button", { name: "Roll a new name" }));
    expect(screen.getByDisplayValue("Cheese-loving Cat")).toBeTruthy();
    expect(result.current.state.nickname).toBe("포포");
    fireEvent.click(screen.getByText("Save"));
    expect(await screen.findByText("Cheese-loving Cat")).toBeTruthy();
    expect(result.current.state).toMatchObject({ nickname: "치즈 먹는 고양이", nicknameEdited: false });
    act(() => result.current.update({ language: "한국어" }));
    expect(screen.getByText("치즈 먹는 고양이")).toBeTruthy();
  } finally {
    random.mockRestore();
    router.dispose();
    act(() => result.current.update(previous));
  }
});

it("주사위를 굴린 뒤 직접 고치면 직접 쓴 이름으로 저장한다", async () => {
  const { result } = renderHook(useGameStore);
  const previous = result.current.state;
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/profile"] });
  render(<RouterProvider router={router} />);
  try {
    fireEvent.click(await screen.findByRole("button", { name: "이름 새로 뽑기" }));
    fireEvent.change(screen.getByLabelText("이름"), { target: { value: "내 포포" } });
    fireEvent.click(screen.getByText("저장"));
    expect(result.current.state).toMatchObject({ nickname: "내 포포", nicknameEdited: true });
  } finally {
    router.dispose();
    act(() => result.current.update(previous));
  }
});

it("여권 보기를 누르면 도장을 찍지 않고 여권만 펼친다", async () => {
  const { result } = renderHook(useGameStore);
  act(() => result.current.update({ best: { "1-1": 1, "1-2": 1, "1-3": 1 } }));
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  render(<RouterProvider router={router} />);
  try {
    fireEvent.click(screen.getByRole("button", { name: "여권 보기" }));
    const passport = await screen.findByRole("dialog", { name: "포포 여권, 스탬프 1개" });
    expect(passport.querySelector("[data-slam]")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("");
    fireEvent.click(screen.getByRole("button", { name: /남산 · 획득/ }));
    expect(passport.querySelectorAll("[data-flipped]")).toHaveLength(1);
  } finally {
    router.dispose();
    act(() => result.current.update({ best: {}, stampDays: undefined }));
  }
});
