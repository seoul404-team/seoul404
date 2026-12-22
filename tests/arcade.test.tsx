// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, act, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
afterEach(cleanup);

it("첫 게임의 성공을 카드와 지도에 반영하고 같은 장소의 잠금을 해제한다", async () => {
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [{ pathname: paths.discover, state: { area: "namsan" } }],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  expect(within(screen.getByLabelText("지도 영역")).queryByRole("link", { name: /통감자/ })).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: /열린 곳/ }));
  fireEvent.click(await screen.findByText(/통감자/));
  fireEvent.click(await screen.findByText("게임으로 열기"));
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
  expect(await screen.findByText("420m")).toBeTruthy();
  expect(screen.getByText("별 3개까지 240m 더")).toBeTruthy();
  fireEvent.click(screen.getByLabelText(/근처 여행지/, { selector: "summary" }));
  const nearby = within(await screen.findByRole("navigation", { name: "근처 여행지" }));
  expect(nearby.getByRole("link", { name: /잠두봉 포토아일랜드/ }).getAttribute("href")).toBe(
    href.place("jamdubong"),
  );
  expect(nearby.getByRole("link", { name: /소요쉼터/ }).getAttribute("target")).toBe("_blank");
  fireEvent.click(await screen.findByText("받은 카드 보기"));
  expect(await screen.findByText("자물쇠")).toBeTruthy();
  expect(screen.getByText("일미집")).toBeTruthy();
  fireEvent.click(screen.getByRole("link", { name: /숨은 명소가 열렸어요/ }));
  expect(await screen.findByText("열린 곳 25 / 29")).toBeTruthy();
  expect(router.state.location.search).toBe("");
  fireEvent.click(screen.getByText("정보 보기"));
  expect(await screen.findByText("가는 법")).toBeTruthy();
  expect(router.state.location.pathname).toBe(href.place("ilmi"));
  fireEvent.click(screen.getByText("지도에서 보기"));
  expect(await screen.findByText("열린 곳 25 / 29")).toBeTruthy();
  router.dispose();
});
