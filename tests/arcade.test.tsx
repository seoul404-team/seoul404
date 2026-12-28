// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, act, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { href } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
afterEach(cleanup);

it("첫 게임의 성공을 카드와 지도에 반영하고 같은 장소의 잠금을 해제한다", async () => {
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [href.districtMap("namsan")],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  expect(within(screen.getByLabelText("지도 영역")).queryByRole("link", { name: /통감자/ })).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: /열린 곳/ }));
  fireEvent.click(await screen.findByText(/나무 사이로/));
  fireEvent.click(await screen.findByText("게임으로 열기"));
  expect(await screen.findByRole("img", { name: /별 1개를 받으면/ })).toBeTruthy();
  expect(screen.getByRole("img", { name: /별 3개를 받으면/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "시작하기" }));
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
  expect(await screen.findByLabelText("이번 기록 420m")).toBeTruthy();
  expect(screen.getByText("240m 더 가면 별 3개!")).toBeTruthy();
  fireEvent.click(screen.getByLabelText(/근처 여행지/, { selector: "summary" }));
  const nearby = within(await screen.findByRole("navigation", { name: "근처 여행지" }));
  expect(nearby.getByRole("link", { name: /잠두봉 포토아일랜드/ }).getAttribute("href")).toBe(
    href.place("jamdubong"),
  );
  expect(nearby.getByRole("link", { name: /소요쉼터/ }).getAttribute("target")).toBe("_blank");
  fireEvent.click(await screen.findByText("카드 받기"));
  expect(await screen.findByText("자물쇠")).toBeTruthy();
  expect(screen.getByText("잠두봉 포토아일랜드")).toBeTruthy();
  expect(screen.queryByText("일미집")).toBeNull();
  fireEvent.click(screen.getByText("숨은 명소가 열렸어요!"));
  const found = within(await screen.findByLabelText("새로 열린 명소"));
  expect(router.state.location.search).toBe("");
  const revealPin = screen.getByLabelText("지도 영역").querySelector(".sm-pin[data-reveal=true]")!;
  expect(revealPin.querySelector(".sm-mask img")?.getAttribute("data-art")).toBe("/v8/pixels/jamdubong-locked.webp");
  expect(revealPin.querySelectorAll("i")).toHaveLength(10);
  expect(revealPin.querySelectorAll(".sm-spark")).toHaveLength(3);
  fireEvent.click(found.getByRole("button", { name: "잠두봉 포토아일랜드" }));
  expect(await screen.findByText("가는 법")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("닫기"));
  await act(() => router.navigate(href.districtMap("namsan")));
  expect(await screen.findByText("열린 곳 24 / 29")).toBeTruthy();
  router.dispose();
});

it("1-1 재도전으로 별 3개를 처음 얻으면 감자탕집만 추가 개방하고 중복 보상을 주지 않는다", async () => {
  const { games } = await import("../src/features/games");
  const { finish } = await import("../src/features/progress");
  finish(games[0], "retry-first", { stars: 1, score: 300, unit: "m" });
  finish(games[0], "retry-three", { stars: 3, score: 720, unit: "m" });
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [href.result("retry-three")],
  });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText("지도에서 보기"));
  expect((await screen.findByLabelText("새로 열린 명소")).textContent).toContain("일미집");
  await act(() => router.navigate(href.districtMap("namsan")));
  expect(screen.getByText("열린 곳 25 / 29")).toBeTruthy();
  router.dispose();
});
