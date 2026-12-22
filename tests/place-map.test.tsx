// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
afterEach(cleanup);

function openMap(state: { area?: string; placeId?: string; filter?: string; directions?: boolean }) {
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [{ pathname: paths.discover, state }],
  });
  render(<RouterProvider router={router} />);
  return router;
}

it("남산 지도에는 미해금 핀이 표시되지 않고 필터에 따라 장소와 요약이 바뀐다", async () => {
  const router = openMap({ area: "namsan" });
  const view = screen.getByLabelText("지도 영역");
  const grid = within(view);
  const map = screen.getByLabelText("서울 발견 지도");
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  fireEvent.keyDown(view, { key: "ArrowRight" });
  expect(parseFloat(map.style.getPropertyValue("--offset-x"))).toBeCloseTo(-29 / 4.3);
  fireEvent.keyDown(view, { key: "+" });
  expect(map.style.getPropertyValue("--zoom")).toBe("1.5");
  const nav = within(screen.getByLabelText("장소 필터"));
  expect(grid.queryAllByRole("link", { name: /숨은 명소/ })).toHaveLength(0);
  for (const group of ["회현·명동", "필동·장충", "후암동", "해방촌"]) {
    expect(grid.getByRole("link", { name: new RegExp(group) }).getAttribute("href")).toBe(
      paths.placeList,
    );
  }
  for (const [filter, name] of [
    ["먹거리", "101번지 남산돈까스"],
    ["카페/바", "카페 피크닉"],
    ["볼거리", "N서울타워"],
    ["산책", "백범광장"],
    ["숨은 명소", "성곽 계단 사이로 서울의 지붕이 펼쳐져요"],
    ["전체", "N서울타워"],
  ]) {
    fireEvent.click(nav.getByRole("button", { name: filter }));
    await nav.findByRole("button", { name: filter, pressed: true });
    expect(map.style.getPropertyValue("--zoom")).toBe("1");
    expect(map.style.getPropertyValue("--offset-x")).toBe("0%");
    expect(screen.getByRole("heading", { name })).toBeTruthy();
    expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
    expect(screen.queryByText("잠두봉 포토아일랜드")).toBeNull();
    expect(router.state.location.search).toBe("");
  }
  fireEvent.click(screen.getByRole("link", { name: /열린 곳/ }));
  fireEvent.click(await screen.findByText(/통감자/));
  await screen.findByText("게임으로 열기");
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  expect(router.state.location.pathname).toBe(href.place("ilmi"));
  router.dispose();
});

it("장소 핀을 눌러 요약을 연 후 선택한 장소와 필터를 유지해 지도와 목록을 오간다", async () => {
  const router = openMap({ area: "namsan", filter: "먹거리" });
  fireEvent.click(screen.getByRole("link", { name: "목멱산방" }));
  fireEvent.click(await screen.findByText("지도에서 보기"));
  await screen.findByRole("heading", { name: "목멱산방" });
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  expect(screen.getByRole("link", { name: "정보 보기" }).getAttribute("href")).toBe(
    href.place("mokmyeok"),
  );
  fireEvent.click(screen.getByRole("link", { name: /열린 곳/ }));
  await screen.findByText("남산 장소 목록");
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  expect(router.state.location.state).toMatchObject({ area: "namsan", filter: "먹거리" });
  expect(router.state.location.search).toBe("");
  router.dispose();
});

it("망원시장 길찾기는 실제 지도 링크를 사용하고 내 위치를 허용하면 서울 지도로 복귀한다", async () => {
  const router = openMap({ placeId: "market", directions: true });
  expect(screen.getByRole("link", { name: "망원동" }).getAttribute("href")).toBe(
    href.district("mangwon"),
  );
  expect(screen.getByText(/망원역/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "길찾기" }).getAttribute("href")).toBe(
    "https://map.naver.com/p/search/망원시장",
  );
  fireEvent.click(screen.getByRole("button", { name: "내 위치" }));
  fireEvent.click(await screen.findByText("한 번 허용"));
  await screen.findByRole("button", { name: "내 위치 확인" });
  expect(screen.queryByRole("heading", { name: "망원시장" })).toBeNull();
  expect(router.state.location.search).toBe("");
  router.dispose();
});
