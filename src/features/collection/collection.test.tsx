// @vitest-environment jsdom
import "../../../tests/explorationSession";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it } from "vitest";
import { findPlace, places } from "../places";
import { cardCount, cards, isEarned, placeOf } from "./model/cards";
import { Collection } from "./pages/Collection";
import { paths } from "../../shared/navigation/paths";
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
  expect(screen.getByText("카드 0 / 9")).toBeTruthy();
  expect(screen.getAllByText("???")).toHaveLength(9);
  fireEvent.click(screen.getByText("업적"));
  expect(screen.getByText("0 / 33")).toBeTruthy();
  const awards = screen.getAllByRole("listitem");
  expect(awards).toHaveLength(33);
  expect(awards.every(item => !item.querySelector("button"))).toBe(true);
  expect(screen.getByText("서울 완벽").closest("li")?.querySelectorAll('img[src$="/seoul-locked.webp"]')).toHaveLength(1);
  for (const award of awards) {
    expect(award.querySelector("b")?.textContent).toBeTruthy();
    expect(award.querySelector("small")?.textContent).toBeTruthy();
  }
  expect(screen.getByText("한강 라면·드론쇼 모두 클리어")).toBeTruthy();
  expect(screen.getByText("0 / 2")).toBeTruthy();
  expect(screen.getByText("오늘도 숯불구이")).toBeTruthy();
  expect(screen.getByText("한강 라면집 사장님").closest("li")?.querySelectorAll("img")).toHaveLength(1);
  for (const [name, size] of [["탐사", 5], ["별 수집", 10], ["게임 도전", 9], ["누적 기록", 9]] as const) {
    fireEvent.click(screen.getByRole("button", { name }));
    expect(screen.getByText("업적 0 / " + size)).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(size);
    expect(screen.getByText("0 / 33")).toBeTruthy();
  }
  fireEvent.click(screen.getByText("카드"));
  expect(screen.getByText("카드 0 / 9")).toBeTruthy();
  fireEvent.click(screen.getByText("업적"));
  expect(screen.getByRole("button", { name: "누적 기록" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "전체" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(33);
  fireEvent.click(screen.getByText("카드"));
  expect(screen.getByText("카드 0 / 9")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "을지로" }));
  expect(await screen.findByText("카드 0 / 11")).toBeTruthy();
  expect(screen.getAllByText("???")).toHaveLength(11);
});

it("물건과 장소 필터는 모든 동네에서 해당 카드만 보여 준다", async () => {
  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state: { filter: "전체" } }]}>
    <Collection />
  </MemoryRouter>);
  const filters = screen.getByRole("navigation", { name: "카드 분류" });
  fireEvent.click(within(filters).getByRole("button", { name: "물건" }));
  expect(await screen.findByText("카드 0 / 4")).toBeTruthy();
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(5);
  expect(screen.getAllByText("???")).toHaveLength(16);
  const art = [...document.querySelectorAll(".rm-card-grid img")].map(img => img.getAttribute("src"));
  expect(art).toEqual(cards.filter(card => !card.place).map(({ game }) => `/v8/items/${game.code}-locked.webp`));
  fireEvent.click(within(filters).getByRole("button", { name: "장소" }));
  expect(await screen.findByText("카드 0 / 7")).toBeTruthy();
  expect(screen.getAllByText("???")).toHaveLength(30);
  const shadows = [...document.querySelectorAll(".rm-card-grid img")].map(img => img.getAttribute("src"));
  const own = cards.filter(card => card.place).map(card => placeOf(card)!);
  expect(shadows.sort()).toEqual(own.map(place => place.lockedThumb).sort());
  expect(screen.getByText("0 / " + cardCount)).toBeTruthy();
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
    expect(screen.getByText("을지로 완벽").closest("li")?.querySelectorAll("img")).toHaveLength(1);
    fireEvent.click(screen.getByText("서울 완벽"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("서울 완벽").closest("li")?.querySelectorAll('img[src$="/seoul.webp"]')).toHaveLength(1);
    expect(screen.getByText("라면 고수").closest("li")?.querySelectorAll("img")).toHaveLength(1);
    expect(screen.getByText("한강 라면집 사장님").closest("li")?.querySelectorAll("img")).toHaveLength(1);
  } finally {
    act(() => setOpenAll(false));
  }
  expect(screen.getByText("0 / 33")).toBeTruthy();
  expect(screen.getByText("0 / 1080")).toBeTruthy();
});

it("보상 카드가 아닌 숨은 명소도 장소 카드로 보이고 지도와 같은 별 수로 열린다", () => {
  const ids = cards.flatMap(card => card.place ? [placeOf(card)!.id] : []);
  const hidden = places.filter(place => place.game);
  // 을지로 노가리골목처럼 처음부터 열려 있는 곳은 싣지 않는다.
  expect([...ids].sort()).toEqual(hidden.map(place => place.id).sort());
  for (const place of hidden) expect(place.lockedThumb).toBeTruthy();
  const ilmi = cards.find(card => card.spot === "ilmi")!;
  expect(isEarned(ilmi, (_, minimum = 1) => minimum <= 2)).toBe(false);
  expect(isEarned(ilmi, (_, minimum = 1) => minimum <= 3)).toBe(true);

  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state: { filter: "남산" } }]}>
    <Collection />
  </MemoryRouter>);
  const { hint, lockedThumb } = placeOf(ilmi)!;
  const card = screen.getByRole("button", { name: hint + " 장소 카드 (잠김)" });
  expect(card.querySelector("img")?.getAttribute("src")).toBe(lockedThumb);
  fireEvent.click(card);
  const dialog = screen.getByRole("dialog", { name: "아직 못 얻은 카드" });
  expect(dialog.textContent).toContain("별 3개");
  expect(dialog.textContent).toContain(hint);
  expect(dialog.textContent).not.toContain("일미집");
});

it("획득 전 전달된 보상 상태로는 물건을 열 수 없다", () => {
  const state = { code: "2-3", place: false };
  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state }]}>
    <Collection />
  </MemoryRouter>);
  expect(screen.queryByRole("dialog", { name: "드론" })).toBeNull();
  expect(screen.getByText("0 / " + cardCount)).toBeTruthy();
});

it("보상 카드로 진입하면 그 지역과 획득 카드를 찾는다", async () => {
  const { game } = cards[0];
  finish(game, "collection-1", { stars: 1, score: 240, unit: "점" });
  const entry = (place: boolean) => ({ pathname: paths.collection, state: { code: game.code, place } });
  const place = render(<MemoryRouter initialEntries={[entry(true)]}><Collection /></MemoryRouter>);
  const target = screen.getByRole("button", { name: game.place + " 장소 카드" });
  expect(document.activeElement).toBe(target);
  expect(screen.getByText("카드 2 / 8")).toBeTruthy();
  place.unmount();

  const item = render(<MemoryRouter initialEntries={[entry(false)]}><Collection /></MemoryRouter>);
  const dialog = screen.getByRole("dialog", { name: game.item });
  expect(within(dialog).getByText("같이 받은 장소").getAttribute("href")).toBe("/places/jamdubong");
  fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  item.unmount();
});
