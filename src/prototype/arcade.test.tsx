// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { ArcadeRoutes } from "./arcade";
import { Discover } from "./Discover";
import { TravelRoutes } from "./travel";
import { href, paths } from "../shared/navigation/paths";

afterEach(cleanup);

it("첫 게임의 성공을 카드와 지도에 반영하고 같은 장소의 잠금을 해제한다", async () => {
  const router = createMemoryRouter(
    [{ path: paths.discover, Component: Discover }, ...TravelRoutes, ...ArcadeRoutes],
    { initialEntries: [paths.discover] },
  );
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /통감자/ }));
  fireEvent.click(await screen.findByText("게임하러 가기"));
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-1 미니게임");
  expect(router.state.location.pathname).toBe(href.tutorial("1-1"));
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        source: frame.contentWindow,
        origin: "null",
        data: { type: "arcade:finish", code: "1-1", score: 420, unit: "m", stars: 2 },
      }),
    );
  });
  fireEvent.click(await screen.findByText("받은 카드 보기"));
  expect(await screen.findByText("자물쇠")).toBeTruthy();
  expect(screen.getByText("일미집")).toBeTruthy();
  fireEvent.click(screen.getByText("서울 지도에서 보기"));
  expect(await screen.findByText("열린 곳 25 / 29")).toBeTruthy();
  expect(router.state.location.search).toBe("");
  fireEvent.click(screen.getByText("정보 보기"));
  expect(await screen.findByText("가는 법")).toBeTruthy();
  expect(router.state.location.pathname).toBe(href.place("ilmi"));
  router.dispose();
});
