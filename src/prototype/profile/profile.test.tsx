// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ProfileRoutes } from "./index";

afterEach(cleanup);

it("프로필과 국적을 저장하고 내 여권에 반영한다", async () => {
  const router = createMemoryRouter(ProfileRoutes, { initialEntries: ["/my"] });
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByText("게스트 여행자"));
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

it("게스트 시작부터 첫 선물을 받고 발견 투어로 진입한다", async () => {
  const router = createMemoryRouter([...ProfileRoutes, { path: "/discover", element: <div>지도</div> }], {
    initialEntries: ["/onboarding"],
  });
  render(<RouterProvider router={router} />);
  fireEvent.click(screen.getByLabelText("서울404 시작"));
  fireEvent.click(screen.getByText("이 언어로 할래요"));
  fireEvent.click(screen.getByText("SKIP"));
  fireEvent.click(screen.getByText("게스트로 시작하기"));
  fireEvent.click(screen.getByText("선물 받기"));
  expect(await screen.findByText("지도")).toBeTruthy();
  expect(router.state.location.state).toEqual({ welcomeTour: true });
  router.dispose();
});
