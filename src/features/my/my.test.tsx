// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";
import { useGameStore } from "../progress";
import { myRoutes } from "./routes";

afterEach(cleanup);

it("새 여권은 스탬프와 저장한 곳이 없고 현재 목록에 있는 장소만 한 번씩 센다", () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  const { result } = renderHook(useGameStore);
  render(<RouterProvider router={router} />);
  expect(screen.getByText("0 / 5")).toBeTruthy();
  expect(screen.getByText("0곳")).toBeTruthy();
  expect(screen.getByText("미설정")).toBeTruthy();
  expect(screen.queryByText("No. 404-0001")).toBeNull();
  act(() => result.current.update({ saved: ["tower", "tower", "unknown"] }));
  expect(screen.getByText("1곳")).toBeTruthy();
  act(() => result.current.update({ saved: [] }));
  router.dispose();
});

it("프로필과 국적을 저장하고 내 여권에 반영한다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my"] });
  render(<RouterProvider router={router} />);
  const { result } = renderHook(useGameStore);
  fireEvent.click(screen.getByText(result.current.state.nickname));
  const name = await screen.findByLabelText("이름");
  fireEvent.change(name, { target: { value: "포포" } });
  fireEvent.click(screen.getByLabelText("보라"));
  fireEvent.click(screen.getByText("저장"));
  expect(await screen.findByText("포포")).toBeTruthy();
  fireEvent.click(screen.getByText("국적"));
  fireEvent.change(await screen.findByRole("searchbox"), { target: { value: "미국" } });
  fireEvent.click(screen.getByText("미국"));
  fireEvent.click(screen.getByText("저장"));
  expect(await screen.findByText("미국")).toBeTruthy();
  expect(router.state.location.pathname).toBe("/my");
  expect(router.state.location.search).toBe("");
  router.dispose();
});

it("긴급 연락처 직행 시 MY 원화를 외부 요청 없이 표시하고 닫으면 MY로 돌아간다", async () => {
  const router = createMemoryRouter(myRoutes, { initialEntries: ["/my/emergency"] });
  const { container } = render(<RouterProvider router={router} />);
  expect(screen.getByRole("heading", { name: "긴급 연락처" })).toBeTruthy();
  expect(container.querySelectorAll(".pr-number")).toHaveLength(4);
  const art = container.querySelectorAll(".pr-my img");
  expect(art).toHaveLength(14);
  for (const image of art) expect(image.getAttribute("src")).toMatch(/^data:image\//);
  fireEvent.click(screen.getByLabelText("긴급 연락처 닫기"));
  await screen.findByRole("link", { name: /긴급 연락처/ });
  expect(router.state.location.pathname).toBe("/my");
  expect(container.querySelector(".pr-emergency")).toBeNull();
  router.dispose();
});
