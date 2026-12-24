// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { mockLocation } from "./mockLocation";
import { afterEach, expect, it, vi } from "vitest";
import { createSeoulRoutes } from "../src/app/router";
import { href } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function openMap(pathname: string, state?: { filter?: string; directions?: boolean }) {
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [{ pathname, state }],
  });
  render(<RouterProvider router={router} />);
  return router;
}

it("남산 지도에서 잠긴 핀은 이름을 숨기고 필터에 따라 장소와 요약이 바뀐다", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const router = openMap(href.districtMap("namsan"));
  const view = screen.getByLabelText("지도 영역");
  const grid = within(view);
  const map = screen.getByLabelText("서울 발견 지도");
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  fireEvent.keyDown(view, { key: "ArrowRight" });
  expect(parseFloat(map.style.getPropertyValue("--offset-x"))).toBeCloseTo(-29 / 4.3);
  fireEvent.keyDown(view, { key: "+" });
  expect(map.style.getPropertyValue("--zoom")).toBe("1.5");
  const nav = within(screen.getByLabelText("장소 필터"));
  expect(grid.queryAllByRole("button", { name: /숨은 명소/ })).toHaveLength(0);
  for (const group of ["회현·명동", "필동·장충", "후암동", "해방촌"]) {
    expect(grid.getByRole("button", { name: new RegExp(group) }).getAttribute("aria-haspopup")).toBe("dialog");
  }
  for (const [filter, name] of [
    ["먹거리", "101번지 남산돈까스"],
    ["카페/바", "카페 피크닉"],
    ["볼거리", "N서울타워"],
    ["산책", "남산골한옥마을"],
    ["숨은 명소", "나무 사이로 도심이 열리는 전망대"],
    ["전체", "N서울타워"],
  ]) {
    fireEvent.click(nav.getByRole("button", { name: filter }));
    await nav.findByRole("button", { name: filter, pressed: true });
    expect(map.style.getPropertyValue("--zoom")).toBe("1");
    expect(map.style.getPropertyValue("--offset-x")).toBe("0%");
    expect(screen.getByRole("heading", { name })).toBeTruthy();
    expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
    expect(screen.queryByText("잠두봉 포토아일랜드")).toBeNull();
    if (filter === "숨은 명소") expect(grid.getAllByRole("button", { name: /숨은 명소/ })).toHaveLength(6);
    if (filter === "카페/바") {
      expect(grid.queryByRole("button", { name: "클리프 서울" })).toBeNull();
      expect(grid.getByRole("button", { name: /남산 언덕에서 즐기는 전망과 브런치/ }).getAttribute("aria-haspopup")).toBe("dialog");
    }
    if (filter === "볼거리") expect(grid.getByRole("button", { name: "고요서사" })).toBeTruthy();
    if (filter === "산책") expect(screen.getByText("남산 · 산책")).toBeTruthy();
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
  const router = openMap(href.districtMap("namsan"), { filter: "먹거리" });
  const pin = within(screen.getByLabelText("지도 영역")).getByRole("button", { name: "목멱산방" });
  fireEvent.click(pin);
  const summary = within(await screen.findByLabelText("장소 요약"));
  expect(summary.queryByRole("link", { name: /상세 보기/ })).toBeNull();
  expect(router.state.location.pathname).toBe(href.districtMap("namsan"));
  fireEvent.click(summary.getByRole("button", { name: "목멱산방" }));
  const detail = within(await screen.findByLabelText("장소 상세"));
  expect(detail.getByRole("link", { name: "목멱산방 상세 보기" }).getAttribute("href")).toBe(href.placeDetail("mokmyeok"));
  fireEvent.click(detail.getByRole("button", { name: "닫기" }));
  fireEvent.click(within(screen.getByLabelText("장소 요약")).getByRole("button", { name: "닫기" }));
  fireEvent.click(screen.getByRole("link", { name: /열린 곳/ }));
  await screen.findByText("남산 장소 목록");
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  expect(router.state.location).toMatchObject({ pathname: href.districtPlaces("namsan"), state: { filter: "먹거리" } });
  expect(router.state.location.search).toBe("");
  router.dispose();
});

it("동네 지도에서 장소 카드를 열고 묶음을 선택하면 목록만 남는다", async () => {
  const router = openMap(href.districtMap("namsan"));
  const map = within(screen.getByLabelText("지도 영역"));
  fireEvent.click(map.getByRole("button", { name: "N서울타워" }));
  await screen.findByLabelText("장소 요약");
  fireEvent.click(map.getByRole("button", { name: /해방촌/ }));
  const list = screen.getByRole("dialog", { name: "주변 장소" });
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  expect(screen.queryByRole("heading", { name: "N서울타워" })).toBeNull();
  fireEvent.click(list);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByLabelText("장소 요약")).toBeNull();
  router.dispose();
});

it("망원시장 길찾기는 실제 지도 링크를 사용하고 내 위치를 허용하면 실제 지도를 연다", async () => {
  mockLocation();
  const router = openMap(href.placeMap("market"), { directions: true });
  expect(screen.getByRole("link", { name: "망원동" }).getAttribute("href")).toBe(
    href.district("mangwon"),
  );
  expect(screen.getByText(/망원역/)).toBeTruthy();
  expect(screen.getByRole("link", { name: "길찾기" }).getAttribute("href")).toBe(
    "https://map.naver.com/p/search/망원시장",
  );
  fireEvent.click(screen.getByRole("button", { name: "내 위치" }));
  fireEvent.click(await screen.findByText("이번만 확인"));
  await screen.findByLabelText("포포 · 내 위치");
  expect(router.state.location.pathname).toBe("/discover/map");
  expect(screen.queryByRole("heading", { name: "망원시장" })).toBeNull();
  expect(router.state.location.search).toBe("");
  router.dispose();
});
