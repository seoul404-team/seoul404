// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it } from "vitest";
import { findPlace } from "../places";
import { cardCount, cards } from "./model/cards";
import { Collection } from "./pages/Collection";
import { href, paths } from "../../shared/navigation/paths";
import { finish, setOpenAll } from "../progress";

afterEach(cleanup);

it("첫 도감은 0장이고 잠긴 카드를 눌러도 장소 이름 대신 힌트만 보여 준다", () => {
  render(
    <MemoryRouter>
      <Collection />
    </MemoryRouter>,
  );
  expect(screen.getByText("도감 보기").closest("a")).toBeNull();
  fireEvent.click(screen.getByLabelText("도감 둘러보기"));
  expect(screen.getByText("0 / " + cardCount)).toBeTruthy();
  const locked = screen.getAllByText("???");
  expect(locked).toHaveLength(cardCount);
  fireEvent.click(locked[0]);
  const dialog = screen.getByRole("dialog", { name: "아직 못 얻은 카드" });
  const place = findPlace(cards[0].game)!;
  expect(within(dialog).getByText("힌트 · " + place.hint)).toBeTruthy();
  expect(dialog.textContent).not.toContain(place.name);
});

it("지역 필터와 업적 탭을 전환해도 잠금 상태와 수집 수가 유지된다", async () => {
  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state: { filter: "망원동" } }]}>
    <Collection />
  </MemoryRouter>);
  expect(screen.getByText("카드 0 / 6")).toBeTruthy();
  expect(screen.getAllByText("???")).toHaveLength(6);
  fireEvent.click(screen.getByText("업적"));
  expect(screen.getByText("0 / 33")).toBeTruthy();
  const awards = screen.getAllByRole("listitem");
  expect(awards).toHaveLength(33);
  expect(screen.getByText("서울 완벽").closest("button")?.querySelectorAll('img[src$="star-empty.webp"]')).toHaveLength(1);
  for (const award of awards) {
    expect(award.querySelector("b")?.textContent).toBeTruthy();
    expect(award.querySelector("small")?.textContent).toBeTruthy();
  }
  expect(screen.getByText("한강 라면·드론쇼 모두 클리어")).toBeTruthy();
  expect(screen.getByText("0 / 2")).toBeTruthy();
  expect(screen.getByText("오늘도 숯불구이")).toBeTruthy();
  expect(screen.getByText("한강 라면집 사장님").closest("button")?.querySelectorAll("img")).toHaveLength(3);
  for (const [name, size] of [["탐사", 5], ["별 수집", 10], ["게임 도전", 9], ["누적 기록", 9]] as const) {
    fireEvent.click(screen.getByRole("button", { name }));
    expect(screen.getByText("업적 0 / " + size)).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(size);
    expect(screen.getByText("0 / 33")).toBeTruthy();
  }
  fireEvent.click(screen.getByText("카드"));
  expect(screen.getByText("카드 0 / 6")).toBeTruthy();
  fireEvent.click(screen.getByText("업적"));
  expect(screen.getByRole("button", { name: "누적 기록" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "전체" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(33);
  fireEvent.click(screen.getByText("카드"));
  expect(screen.getByText("카드 0 / 6")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "을지로" }));
  expect(await screen.findByText("카드 0 / 8")).toBeTruthy();
  expect(screen.getAllByText("???")).toHaveLength(8);
});

it("업적 상세에서 진행도와 게임 잠금 상태에 맞는 경로를 보여 주고 닫으면 필터를 유지한다", () => {
  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state: { filter: "전체" } }]}>
    <Collection />
  </MemoryRouter>);
  fireEvent.click(screen.getByText("업적"));
  fireEvent.click(screen.getByRole("button", { name: "게임 도전" }));
  fireEvent.click(screen.getByText("겉바속촉"));
  const sheet = screen.getByRole("dialog", { name: "겉바속촉" });
  expect(sheet.querySelector("[data-popo-mood]")?.getAttribute("data-popo-mood")).toBe("wink");
  const bar = within(sheet).getByRole("progressbar") as HTMLProgressElement;
  expect([bar.value, bar.max]).toEqual([0, 3]);
  expect(within(sheet).getByRole("link", { name: "도전하기" }).getAttribute("href")).toBe(href.tutorial("1-2"));
  fireEvent.keyDown(sheet, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("button", { name: "게임 도전" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByText("라면 고수"));
  expect(screen.getByRole("link", { name: "잠금 해제 방법 보기" }).getAttribute("href")).toBe(paths.exploration);
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  fireEvent.click(screen.getByRole("button", { name: "탐사" }));
  fireEvent.click(screen.getByText("한강 산책"));
  const river = screen.getByRole("dialog", { name: "한강 산책" });
  expect(river.querySelector("[data-popo-mood]")?.getAttribute("data-popo-mood")).toBe("happy");
  const walk = within(river);
  expect(walk.getByText("2-2 한강 라면")).toBeTruthy();
  expect(walk.getByText("2-3 한강 드론쇼")).toBeTruthy();
  expect(walk.getByRole("link", { name: "탐사 맵으로 가기" }).getAttribute("href")).toBe(paths.exploration);
});

it("자유 모드에서 업적과 진행도를 모두 채워 보여 주고 끄면 실제 기록으로 복귀한다", () => {
  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state: { filter: "전체" } }]}>
    <Collection />
  </MemoryRouter>);
  fireEvent.click(screen.getByText("업적"));
  try {
    act(() => setOpenAll(true));
    expect(screen.getByText("33 / 33")).toBeTruthy();
    expect(screen.getAllByRole("listitem").every(item => item.dataset.earned === "true")).toBe(true);
    expect(screen.getByText("1080 / 1080")).toBeTruthy();
    expect(screen.getAllByText("업적 9 / 9")).toHaveLength(2);
    expect(screen.getByText("업적 10 / 10")).toBeTruthy();
    expect(screen.getByText("을지로 완벽").closest("button")?.querySelectorAll("img")).toHaveLength(1);
    expect(screen.getByText("서울 완벽").closest("button")?.querySelector("svg")).toBeTruthy();
    fireEvent.click(screen.getByText("서울 완벽"));
    const seoul = screen.getByRole("dialog", { name: "서울 완벽" });
    expect(seoul.querySelectorAll('img[src$="star-gold.webp"]')).toHaveLength(1);
    fireEvent.click(within(seoul).getByRole("button", { name: "닫기" }));
    fireEvent.click(screen.getByText("을지로 완벽"));
    const area = within(screen.getByRole("dialog", { name: "을지로 완벽" }));
    expect(area.getByText("12 / 12")).toBeTruthy();
    expect(area.getAllByText(/^5-[1-4] /)).toHaveLength(4);
    expect(area.queryByText(/^4-1 /)).toBeNull();
    fireEvent.click(area.getByRole("button", { name: "닫기" }));
    expect(screen.getByText("라면 고수").closest("button")?.querySelectorAll("img")).toHaveLength(1);
    fireEvent.click(screen.getByText("한강 라면집 사장님"));
    const ramen = screen.getByRole("dialog", { name: "한강 라면집 사장님" });
    expect(ramen.querySelector("[data-popo-mood]")?.getAttribute("data-popo-mood")).toBe("wink");
    expect(ramen.querySelectorAll("img")).toHaveLength(3);
    const chef = within(ramen);
    expect(chef.getByText("이제 물 조절은 눈 감고도 하겠어!")).toBeTruthy();
    expect((chef.getByRole("progressbar") as HTMLProgressElement).position).toBe(1);
    expect(chef.getByRole("link", { name: "다시 플레이" }).getAttribute("href")).toBe(href.tutorial("2-2"));
    fireEvent.click(chef.getByRole("button", { name: "닫기" }));
  } finally {
    act(() => setOpenAll(false));
  }
  expect(screen.getByText("0 / 33")).toBeTruthy();
  expect(screen.getByText("0 / 1080")).toBeTruthy();
});

it("획득 전 전달된 보상 상태로는 물건을 열 수 없다", () => {
  const state = { code: "2-3", place: false };
  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state }]}>
    <Collection />
  </MemoryRouter>);
  expect(screen.queryByRole("dialog", { name: "드론" })).toBeNull();
  expect(screen.getByText("0 / 31")).toBeTruthy();
});

it("보상 카드로 진입하면 그 지역과 획득 카드를 찾는다", async () => {
  const { game } = cards[0];
  finish(game, "collection-1", { stars: 1, score: 240, unit: "점" });
  const entry = (place: boolean) => ({ pathname: paths.collection, state: { code: game.code, place } });
  const place = render(<MemoryRouter initialEntries={[entry(true)]}><Collection /></MemoryRouter>);
  const target = screen.getByRole("button", { name: game.place + " 장소 카드" });
  expect(document.activeElement).toBe(target);
  expect(screen.getByText("카드 2 / 6")).toBeTruthy();
  place.unmount();

  const item = render(<MemoryRouter initialEntries={[entry(false)]}><Collection /></MemoryRouter>);
  const dialog = screen.getByRole("dialog", { name: game.item });
  expect(within(dialog).getByText("같이 받은 장소").getAttribute("href")).toBe("/places/jamdubong");
  fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  item.unmount();
});
