// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { href, paths, tabs } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
function visit(url: string) {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [url] });
  render(<RouterProvider router={router} />);
  return router;
}
afterEach(cleanup);

it("기본 탭과 여권에서만 주 메뉴를 표시한다", async () => {
  const router = visit(paths.discover);
  await screen.findByLabelText("서울 발견 지도");
  expect(router.state.location.pathname).toBe(paths.discover);
  for (const url of [...tabs.map(({ page }) => paths[page]), paths.passport]) {
    await act(() => router.navigate(url));
    const menu = screen.getByRole("navigation", { name: "주 메뉴" });
    expect([...menu.querySelectorAll("a")].map((a) => a.pathname)).toEqual(
      tabs.map(({ page }) => paths[page]),
    );
    expect(menu.querySelector("a.active")?.getAttribute("href")).toBe(
      url === paths.passport ? paths.my : url,
    );
  }
  await act(() => router.navigate(paths.saved));
  expect(screen.queryByLabelText("주 메뉴")).toBeNull();
  expect(screen.getByRole("heading", { name: "저장한 곳" })).toBeTruthy();
  router.dispose();
});

it("장소 상세에서 뒤로 가면 목록의 필터가 복원되고 주소에는 ID만 표시된다", async () => {
  const router = visit(paths.placeList);
  fireEvent.click(screen.getByText("먹거리"));
  fireEvent.click(await screen.findByText("101번지 남산돈까스"));
  fireEvent.click(await screen.findByLabelText("101번지 남산돈까스 상세 보기"));
  await screen.findByText("왜 좋은지");
  expect(router.state.location).toMatchObject({ pathname: href.placeDetail("tonkatsu"), search: "" });
  await act(() => router.navigate(-1));
  expect(router.state.location.pathname).toBe(href.place("tonkatsu"));
  await act(() => router.navigate(-1));
  expect(router.state.location).toMatchObject({
    pathname: paths.placeList,
    state: { filter: "먹거리" },
    search: "",
  });
  expect(screen.queryByText("N서울타워")).toBeNull();
  router.dispose();
});

it("게임으로 바로 진입한 뒤 나가면 같은 게임에 초점을 맞춘다", async () => {
  const code = "1-1";
  const router = visit(href.play(code));
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-1 미니게임");
  expect(screen.queryByLabelText("주 메뉴")).toBeNull();
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow,
      origin: "null",
      data: { type: "arcade:exit", code },
    }));
  });
  const selected = await screen.findByRole("button", { name: "1-1 끝없는 남산", pressed: true });
  expect(selected).toBeTruthy();
  expect(router.state.location).toMatchObject({ pathname: paths.exploration, search: "", state: { code } });
  router.dispose();
});

it.each(["/404", href.play("unknown"), href.play("bonus-2"), href.result("missing"), href.cards("missing")])(
  "없는 주소나 기록 %s 에서 서울 지도로 돌아간다",
  async (url) => {
    const router = visit(url);
    fireEvent.click(await screen.findByRole("link", { name: "서울 지도로" }));
    await screen.findByLabelText("서울 발견 지도");
    expect(router.state.location.pathname).toBe(paths.discover);
    router.dispose();
  },
);
