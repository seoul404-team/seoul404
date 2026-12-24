// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, expect, it } from "vitest";
import { findPlace } from "../places";
import { cardCount, cards } from "./model/cards";
import { Collection } from "./pages/Collection";
import { Search } from "./pages/Search";
import { paths } from "../../shared/navigation/paths";
import { finish } from "../progress";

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
  expect(screen.getByText("0 / 9")).toBeTruthy();
  fireEvent.click(screen.getByText("카드"));
  expect(screen.getByText("카드 0 / 6")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "을지로" }));
  expect(await screen.findByText("카드 0 / 8")).toBeTruthy();
  expect(screen.getAllByText("???")).toHaveLength(8);
});

it("획득 전 전달된 보상 상태로는 물건을 열 수 없다", () => {
  const state = { code: "2-3", place: false };
  render(<MemoryRouter initialEntries={[{ pathname: paths.collection, state }]}>
    <Collection />
  </MemoryRouter>);
  expect(screen.queryByRole("dialog", { name: "드론" })).toBeNull();
  expect(screen.getByText("0 / 31")).toBeTruthy();
});

it("보상 카드로 진입하면 그 지역과 획득 카드를 찾고, 검색에서 돌아와도 물건 시트는 다시 열리지 않는다", async () => {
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
  expect(screen.queryByText("무엇을 찾고 있냥?")).toBeNull();
  item.unmount();

  render(<MemoryRouter initialEntries={[paths.collection, paths.search]}>
    <Routes>
      <Route path={paths.collection} element={<Collection />} />
      <Route path={paths.search} element={<Search />} />
    </Routes>
  </MemoryRouter>);
  const search = await screen.findByRole("searchbox");
  fireEvent.change(search, { target: { value: "자물쇠" } });
  fireEvent.submit(search.closest("form")!);
  fireEvent.change(search, { target: { value: "김밥" } });
  expect(screen.getByText("최근 찾은 것")).toBeTruthy();
  expect(screen.getByText("찾는 카드가 없어요")).toBeTruthy();
  fireEvent.click(screen.getByText("자물쇠"));
  expect(screen.queryByText("찾는 카드가 없어요")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  expect(await screen.findByText("카드 2 / 6")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});
