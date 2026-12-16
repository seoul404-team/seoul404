// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from "@testing-library/react";
import { it, expect, afterEach } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";
import { createSeoulRoutes } from "../src/app/router";
import { createDemoServices } from "../src/demo/services";
afterEach(cleanup);
it("도감 검색 → 물건 → 꾸미기가 주소에 필터를 노출하지 않는다", async () => {
  const api = createDemoServices();
  const sig = new AbortController().signal;
  await api.session.complete("/base", sig);
  await api.games.submit({ gameId: "g1", runId: "abc", success: true }, sig);
  const r = createMemoryRouter(createSeoulRoutes(api), {
    initialEntries: ["/collection"],
  });
  render(<RouterProvider router={r} />);
  fireEvent.click(await screen.findByText("카드 검색"));
  const input = await screen.findByRole("searchbox");
  fireEvent.change(input, { target: { value: "없는카드" } });
  expect(screen.getByRole("status").textContent).toContain("없어요");
  fireEvent.change(input, { target: { value: "배지" } });
  expect(r.state.location.search).toBe("");
  fireEvent.click(screen.getByText("물건 · 별 배지"));
  fireEvent.click(screen.getByText("방에 놓기"));
  expect((await screen.findByText("서울템")).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(r.state.location.pathname).toBe("/base/customize");
  expect(r.state.location.search).toBe("");
  r.dispose();
});

it("첫 방문 → 기지 → 게임 결과 → 카드 → 장소 → 지도", async () => {
  const api = createDemoServices();
  const r = createMemoryRouter(createSeoulRoutes(api), {
    initialEntries: ["/"],
  });
  render(<RouterProvider router={r} />);
  const click = async (text: string) => {
    fireEvent.click(await screen.findByText(text));
  };
  await click("그냥 보기 · 기지로");
  await click("게임하기");
  await click("끝없는 남산");
  await click("시작하기");
  await click("일시정지");
  await click("계속하기");
  await click("성공 예시");
  await click("카드 두 장 보기");
  await click("해금된 장소 보기");
  await click("지도에서 보기");
  expect(
    await screen.findByText("지도에서 선택한 대상 · 전망 쉼터"),
  ).toBeTruthy();
  expect(r.state.location.pathname).toBe("/discover");
  expect(r.state.location.search).toBe("");
  r.dispose();
});
