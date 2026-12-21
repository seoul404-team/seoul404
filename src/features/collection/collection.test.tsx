// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it } from "vitest";
import { findPlace } from "../places";
import { cardCount, cards } from "./model/cards";
import { Collection } from "./pages/Collection";

afterEach(cleanup);

it("첫 도감은 0장이고 잠긴 카드를 눌러도 장소 이름 대신 힌트만 보여 준다", () => {
  render(
    <MemoryRouter>
      <Collection />
    </MemoryRouter>,
  );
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
