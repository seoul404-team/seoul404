// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { Guide } from "./Guide";
import { GuideList } from "./GuideList";

afterEach(cleanup);

it("상세 배경에 가이드 목록의 가로·세로 스크롤과 필터를 유지한다", async () => {
  const router = createMemoryRouter([
    { path: paths.guides, element: <main><GuideList /></main> },
    { path: paths.guide, element: <Guide /> },
  ], { initialEntries: [paths.guides] });
  render(<RouterProvider router={router} />);

  fireEvent.click(screen.getByRole("button", { name: "결제" }));
  screen.getByRole("main").scrollTop = 110;
  screen.getByRole("navigation", { name: "동네 추천 가이드" }).scrollLeft = 90;
  fireEvent.click(screen.getByRole("link", { name: "계산하기 4스텝" }));

  const detail = await screen.findByRole("dialog", { name: "시장에서 현금 내는 법" });
  expect(router.state.location.pathname).toBe(href.guide("cash"));
  const underlay = document.querySelector(".tv-guides[aria-hidden]");
  expect(underlay?.parentElement?.scrollTop).toBe(110);
  expect(underlay?.querySelector(".tv-picks")?.scrollLeft).toBe(90);
  expect(detail.querySelectorAll('img[src*="/guide-cash-"]')).toHaveLength(5);
  fireEvent.click(within(detail).getByRole("button", { name: "뒤로" }));
  await screen.findByRole("button", { name: "결제", pressed: true });
  router.dispose();
});
