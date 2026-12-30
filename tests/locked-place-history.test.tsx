// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { createSeoulRouter } from "../src/app/router";
import { href, paths } from "../src/shared/navigation/paths";

// 이 테스트는 첫 안내를 마친 사용자의 지도 내 방문 기록을 검증한다.
vi.hoisted(() => localStorage.setItem("seoul404:local-v9:1", JSON.stringify({ onboarded: true, gift: true })));

HTMLElement.prototype.scrollTo = function (this: HTMLElement, left: number, top: number) {
  this.scrollLeft = left;
  this.scrollTop = top;
} as typeof HTMLElement.prototype.scrollTo;

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

function visit(pathname: string) {
  window.history.replaceState(null, "", pathname);
  const router = createSeoulRouter();
  render(<RouterProvider router={router} />);
  return router;
}

const namsan = href.district("namsan");

it.each([paths.placeList, href.districtPlaces("namsan")])("%s에서 잠긴 카드를 닫으면 같은 필터와 스크롤로 돌아간다", async path => {
  const router = visit(path);
  fireEvent.click(await screen.findByText("숨은 명소"));
  const card = await screen.findByRole("link", { name: /옛 성곽을 따라/ });
  const list = () => document.querySelector<HTMLElement>('[data-restore-scroll="places"]')!;
  const entry = router.state.location.key;
  list().scrollTop = 180;
  fireEvent.click(card);
  fireEvent.click(await screen.findByRole("button", { name: "장소 정보 닫기" }));
  await screen.findByRole("link", { name: /옛 성곽을 따라/ });
  expect(router.state.location).toMatchObject({ key: entry, pathname: path, state: { filter: "숨은 명소" } });
  expect(list().scrollTop).toBe(180);
  router.dispose();
});

it("가이드에서 추천 지역을 바꾸고 발견 탭을 누르면 직전 지도 기록으로 돌아간다", async () => {
  const router = visit(paths.discover);
  fireEvent.change(await screen.findByLabelText("장소 검색"), { target: { value: "남산" } });
  fireEvent.submit(screen.getByLabelText<HTMLInputElement>("장소 검색").form!);
  fireEvent.click(screen.getByRole("button", { name: "남산 동네 보기" }));
  fireEvent.click(screen.getByRole("button", { name: "먹거리" }));
  const entry = router.state.location.key;
  fireEvent.click(screen.getByRole("link", { name: "가이드" }));
  fireEvent.click(await screen.findByRole("button", { name: /남산 추천 가이드/ }));
  fireEvent.click(screen.getByRole("button", { name: "성수" }));
  fireEvent.click(screen.getByRole("link", { name: "발견" }));
  await screen.findByLabelText("지도 영역");
  expect(router.state.location).toMatchObject({ key: entry, pathname: paths.discover, state: { area: "namsan", filter: "먹거리" } });
  router.dispose();
});

const closeCard = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "장소 정보 닫기" }));
  await screen.findByRole("heading", { name: "남산" });
  expect(screen.queryByRole("dialog")).toBeNull();
};

it.each([href.place("dasan"), href.placeDetail("dasan")])(
  "%s 직접 진입 후 잠금 카드를 닫고 남산에서 뒤로 가도 카드가 다시 뜨지 않는다",
  async (pathname) => {
    const router = visit(pathname);
    await closeCard();
    expect(router.state.location.pathname).toBe(namsan);
    fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
    await screen.findByLabelText("지도 영역");
    expect(router.state.location.pathname).toBe(paths.discover);
    router.dispose();
  },
);

it("힌트 검색으로 남산에 진입한 뒤 두 번째 잠금 카드를 닫아도 스크롤을 유지하고 뒤로 한 번에 지도로 돌아간다", async () => {
  const router = visit(paths.discover);
  const map = within(await screen.findByLabelText("지도 영역"));
  expect(map.queryByLabelText(/옛 성곽을 따라 걷는|다산성곽길/)).toBeNull();
  fireEvent.change(screen.getByLabelText("장소 검색"), { target: { value: "옛 성곽을 따라 걷는" } });
  fireEvent.submit(screen.getByLabelText<HTMLInputElement>("장소 검색").form!);
  const results = within(await screen.findByLabelText("검색 결과"));
  fireEvent.click(results.getByRole("button", { name: /옛 성곽을 따라 걷는/ }));
  await closeCard();
  const districtKey = router.state.location.key;
  const list = () => document.querySelector<HTMLElement>('[data-restore-scroll="district"]')!;
  const gallery = () => document.querySelector<HTMLElement>('[data-restore-scroll="gallery"]')!;
  list().scrollTop = 110;
  gallery().scrollLeft = 130;
  fireEvent.click(screen.getByRole("link", { name: /나무 사이 전망대/ }));
  await screen.findByRole("link", { name: "게임으로 열기" });
  expect(router.state.location.pathname).toBe(href.place("jamdubong"));
  expect([list().scrollTop, gallery().scrollLeft]).toEqual([110, 130]);
  await closeCard();
  expect(router.state.location).toMatchObject({ pathname: namsan, key: districtKey });
  expect([list().scrollTop, gallery().scrollLeft]).toEqual([110, 130]);
  window.history.back();
  await screen.findByLabelText("지도 영역");
  expect(router.state.location.pathname).toBe(paths.discover);
  window.history.forward();
  await screen.findByRole("heading", { name: "남산" });
  expect(router.state.location.pathname).toBe(namsan);
  expect(screen.queryByRole("dialog")).toBeNull();
  router.dispose();
});
