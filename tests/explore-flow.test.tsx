// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { href, paths } from "../src/shared/navigation/paths";
import { games, gameTitle } from "../src/features/games";

HTMLElement.prototype.scrollTo = () => {};
beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});
afterEach(cleanup);

async function visit(pathname: string, state?: unknown) {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [{ pathname, state }] });
  render(<RouterProvider router={router} />);
  return router;
}
const getFog = () => parseFloat(document.querySelector<HTMLElement>(".ga-fog")!.style.height);
const getPoint = (index: number) => screen.getByRole("button", { name: gameTitle(games[index]) });

it("지도에서 잠긴 지점을 누르면 선택이나 게임 이동 없이 지금 깰 단계를 안내한다", async () => {
  const router = await visit(paths.exploration);
  expect(getPoint(0).getAttribute("aria-pressed")).toBe("true");
  expect(getPoint(1).getAttribute("aria-disabled")).toBe("true");
  expect(screen.getByText("0 / 51")).toBeTruthy();
  const height = getFog();
  fireEvent.click(getPoint(6));
  expect(getPoint(6).getAttribute("aria-pressed")).toBe("false");
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("1-1 끝없는 남산");
  expect(router.state.location.pathname).toBe(paths.exploration);
  fireEvent.click(screen.getByText("현재 단계로 돌아가기"));
  expect(getPoint(0).getAttribute("aria-pressed")).toBe("true");
  const { finish } = await import("../src/features/progress");
  act(() => {
    finish(games[0], "loss", { stars: 0, score: 0, unit: "m" });
  });
  expect(getFog()).toBe(height);
  act(() => {
    finish(games[0], "win", { stars: 1, score: 300, unit: "m" });
  });
  expect(getFog()).toBeLessThan(height);
  expect(getPoint(1).getAttribute("aria-disabled")).toBe("false");
  expect(getPoint(2).getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(getPoint(1));
  expect(screen.getByText("게임하러 가기").getAttribute("href")).toBe(href.tutorial("1-2"));
  router.dispose();
});

it.each([href.tutorial("1-2"), href.play("2-3"), href.play("5-3"), paths.exploration])(
  "잠긴 주소 또는 선택 상태 %s 로 진입해도 게임 엔진을 실행하지 않는다",
  async (path) => {
    const router = await visit(path, { code: "5-3" });
    expect((await screen.findByRole("status")).textContent).toContain("1-1 끝없는 남산");
    expect(router.state.location.pathname).toBe(paths.exploration);
    expect(document.querySelector("iframe")).toBeNull();
    expect(screen.queryByText("게임하러 가기")).toBeNull();
    router.dispose();
  },
);

it("게임 목록의 잠긴 행과 챕터는 안내만 하고 보너스는 별도로 열린다", async () => {
  const router = await visit(paths.gameList);
  expect(screen.queryByRole("link", { name: /1-2/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /1-2 남산 돈까스/ }));
  expect(screen.getByRole("status").textContent).toContain("1-1 끝없는 남산");
  const button = screen.getByRole("button", { name: /2 망원동/ });
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByText("2-1 시장 카드 뒤집기")).toBeNull();
  expect(screen.getByRole("link", { name: /막차 잡기/ }).getAttribute("href")).toBe(
    href.tutorial("bonus-1"),
  );
  router.dispose();
});

it("챕터를 마치고 나갔다가 돌아와도 다음 이야기로 이어져야 다음 동네가 열린다", async () => {
  const { finish } = await import("../src/features/progress");
  for (const g of games.filter((g) => g.chapter === 1))
    finish(g, g.code, { stars: 1, score: 500, unit: "점" });
  const router = await visit(href.play("2-1"));
  expect((await screen.findByRole("status")).textContent).toContain("남산의 마지막 이야기");
  fireEvent.click(screen.getByText("다음 이야기 보기"));
  fireEvent.click(await screen.findByText(/탭하면 망원동 탐사/));
  await screen.findByRole("button", { name: "2-1 시장 카드 뒤집기", pressed: true });
  router.dispose();
  cleanup();
  vi.resetModules();
  const again = await visit(paths.gameList);
  expect(screen.getByRole("link", { name: /지금 할 차례/ }).getAttribute("href")).toBe(
    href.tutorial("2-1"),
  );
  again.dispose();
});

it("완료하지 않은 이야기와 엔딩으로 직접 들어가도 진행 보상은 나오지 않는다", async () => {
  const router = await visit(href.comic("3"));
  await screen.findByRole("status");
  expect(router.state.location.pathname).toBe(paths.gameList);
  await act(() => router.navigate(paths.ending));
  await screen.findByText("0%");
  expect(router.state.location.pathname).toBe(paths.recovery);
  router.dispose();
});

it("스크롤로 선택한 지점이 화면에서 사라지면 시작 패널이 남지 않는다", async () => {
  const router = await visit(paths.exploration);
  const scroll = document.querySelector(".ga-scroll")!;
  Object.defineProperties(scroll, { clientHeight: { value: 932 }, scrollHeight: { value: 3851 } });
  Object.defineProperty(getPoint(0), "offsetTop", { value: 3549 });
  fireEvent.scroll(scroll, { target: { scrollTop: 2750 } });
  expect(screen.getByText("게임하러 가기")).toBeTruthy();
  fireEvent.scroll(scroll, { target: { scrollTop: 1800 } });
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  fireEvent.click(getPoint(6));
  expect(screen.getByRole("status").textContent).toContain("1-1 끝없는 남산");
  router.dispose();
});

it("도감의 미획득 카드에서도 잠긴 게임을 우회할 수 없다", async () => {
  localStorage.setItem("seoul404:local-v8:1", JSON.stringify({ gift: true }));
  const router = await visit(paths.collection);
  const row = screen.getByText("2-3 한강 드론쇼").parentElement!;
  fireEvent.click(row.querySelector("button")!);
  fireEvent.click(await screen.findByText("잠금 해제 방법 보기"));
  expect((await screen.findByRole("status")).textContent).toContain("1-1 끝없는 남산");
  expect(router.state.location.pathname).toBe(paths.exploration);
  expect(document.querySelector("iframe")).toBeNull();
  router.dispose();
});

it("강남 숨은 명소의 목표 3-2와 실제 진행 단계를 구분하고 다른 지점 선택 시 안내를 갱신한다", async () => {
  const router = await visit(href.place("gangnam-20"));
  fireEvent.click(await screen.findByText("잠금 해제 방법 보기"));
  const notice = await screen.findByRole("status");
  expect(notice.textContent).toContain("이 장소는 3-2 별마당 책 쌓기에서 별 1개 이상");
  expect(notice.textContent).toContain("지금은 1-1 끝없는 남산부터");
  expect(screen.queryByText("게임하러 가기")).toBeNull();
  const { finish } = await import("../src/features/progress");
  act(() => { finish(games[0], "win", { stars: 1, score: 300, unit: "m" }); });
  expect(notice.textContent).toContain("3-2 별마당 책 쌓기");
  expect(notice.textContent).toContain("지금은 1-2 남산 돈까스부터");
  fireEvent.click(getPoint(6));
  expect(notice.textContent).toContain(gameTitle(games[6]));
  expect(notice.textContent).not.toContain("이 장소는");
  fireEvent.click(screen.getByText("현재 단계로 돌아가기"));
  expect(screen.getByText("게임하러 가기").getAttribute("href")).toBe(href.tutorial("1-2"));
  router.dispose();
});
