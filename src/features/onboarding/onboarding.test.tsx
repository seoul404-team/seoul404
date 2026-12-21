// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";
import { onboardingRoutes } from "./routes";

afterEach(cleanup);

it("게스트 시작부터 첫 선물을 받고 발견 투어로 진입한다", async () => {
  const router = createMemoryRouter([...onboardingRoutes, { path: "/discover", element: <div>지도</div> }], {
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
