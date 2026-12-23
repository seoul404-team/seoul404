// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { href, paths } from "../../shared/navigation/paths";
import { placesRoutes } from "./routes";
import { places } from "./data/catalog";

afterEach(cleanup);

it("남산의 장소 29곳과 6개 잠금 장소를 중복 없이 구성한다", () => {
  const namsan = places.filter((p) => p.area === "namsan");
  expect(namsan.length).toBe(29);
  expect(namsan.filter((p) => p.game).length).toBe(6);
  expect(namsan.every((p) => p.tags.includes(p.category))).toBe(true);
  expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
});

it("음식 필터를 선택한 뒤 장소를 저장하고 지도에 돌아가도 같은 필터가 유지된다", async () => {
  const router = createMemoryRouter(
    [...placesRoutes, { path: paths.placeMap, element: <div>서울 지도</div> }],
    {
      initialEntries: ["/discover/places"],
    },
  );
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText("먹거리"));
  expect(await screen.findByText("101번지 남산돈까스")).toBeTruthy();
  expect(screen.queryByText("N서울타워")).toBeNull();
  fireEvent.click(screen.getByText("101번지 남산돈까스"));
  fireEvent.click(await screen.findByText("저장하기"));
  expect(screen.getByText("저장 취소")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("101번지 남산돈까스 상세 보기"));
  expect(await screen.findByText("왜 좋은지")).toBeTruthy();
  fireEvent.click(screen.getByText("지도에서 보기"));
  await screen.findByText("서울 지도");
  expect(router.state.location.search).toBe("");
  expect(router.state.location.pathname).toBe(href.placeMap("tonkatsu"));
  expect(router.state.location.state).toMatchObject({ filter: "먹거리" });
  router.dispose();
});

it("잠긴 명소는 실제 이름을 보여 주지 않고 해당 게임으로 연결한다", async () => {
  const router = createMemoryRouter(placesRoutes, { initialEntries: ["/places/jamdubong"] });
  render(<RouterProvider router={router} />);
  expect((await screen.findByText("게임으로 열기")).getAttribute("href")).toBe("/games/1-1/tutorial");
  expect(screen.queryByText("잠두봉 포토아일랜드")).toBeNull();
  router.dispose();
});
