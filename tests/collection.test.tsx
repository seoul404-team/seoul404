// @vitest-environment jsdom
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { paths } from "../src/shared/navigation/paths";
import { games } from "../src/features/games";
import { finish, finishComic } from "../src/features/progress";
import { cardCount, collected } from "../src/features/collection";
import { findPlace } from "../src/features/places";
import { Unlock } from "../src/features/base";
import { createSeoulRoutes } from "../src/app/router";

HTMLElement.prototype.scrollTo = () => {};
afterEach(cleanup);

it("게임은 장소와 물건을, 장소가 없는 막차 잡기는 물건만 보상으로 줍니다", () => {
  expect(cardCount).toBe(31);
  expect(collected((code) => code === "1-1")).toBe(2);
  expect(collected((code) => code === "bonus-1")).toBe(1);
  expect(collected(() => true)).toBe(cardCount);
  for (const g of games.filter((g) => g.place))
    expect(findPlace(g)?.name).toBe(g.place);
  for (const g of games.filter((g) => !g.place)) expect(findPlace(g)).toBeUndefined();
});

it("획득한 도감 카드만 검색되고, 꾸미기에서 저장한 보상은 기지에 표시됩니다", async () => {
  for (const game of games.filter((g) => g.chapter === 1))
    finish(game, game.code, { stars: 1, score: 500, unit: "점" });
  finishComic(1);
  finish(
    games.find((g) => g.code === "2-1")!,
    "test",
    { stars: 2, score: 200, unit: "점" },
  );
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [paths.search] });
  render(<RouterProvider router={router} />);
  const search = await screen.findByRole("searchbox");
  fireEvent.change(search, { target: { value: "드론" } });
  expect(screen.getByText("찾는 카드가 없어요")).toBeDefined();
  fireEvent.change(search, { target: { value: "호떡" } });
  expect(screen.getByText("훈훈호떡")).toBeDefined();
  expect(router.state.location.search).toBe("");
  fireEvent.click(screen.getByText("호떡 쿠션"));
  fireEvent.click(screen.getByText("방에 놓기"));
  fireEvent.click(await screen.findByText("저장"));
  // 꾸미기에도 같은 문구가 있으므로 기지로 이동한 뒤에 확인한다.
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.base));
  expect(await screen.findByText("꾸민 물건 1개")).toBeDefined();
  router.dispose();
});

it("누적 별이 새 보상 기준에 도달한 경우에만 아이템을 안내합니다", () => {
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <>
          <Unlock total={5} delta={0} />
          <Unlock total={13} delta={2} />
        </>
      ),
    },
  ]);
  render(<RouterProvider router={router} />);
  expect(screen.queryByText("노리개가 열렸어요!")).toBeNull();
  expect(screen.getByText("한복이 열렸어요!")).toBeDefined();
  fireEvent.click(screen.getByText("나중에"));
  expect(screen.queryByText("한복이 열렸어요!")).toBeNull();
  router.dispose();
});
