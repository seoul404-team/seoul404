// @vitest-environment jsdom
import "./explorationSession";
import { cleanup, fireEvent, render, screen, act, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import * as audio from "../src/shared/audio/sound";
import { createSeoulRoutes } from "../src/app/router";
import { href, paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
afterEach(cleanup);

// 목록은 10곳씩 나뉘므로 찾는 장소가 나올 때까지 페이지를 넘긴다.
async function findListed(text: string | RegExp) {
  await screen.findByRole("navigation", { name: "페이지" });
  while (!screen.queryByText(text)) {
    const page = screen.getByRole("link", { current: "page", name: /페이지$/ }).textContent;
    fireEvent.click(screen.getByRole("link", { name: Number(page) + 1 + "페이지" }));
    await waitFor(() => expect(screen.getByRole("link", { current: "page", name: /페이지$/ }).textContent).not.toBe(page));
  }
  return screen.getByText(text);
}

it("동네 게임 목록에서 실패 후 재도전해 나가면 목록을 거치지 않고 출발한 동네로 복귀한다", async () => {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.district("namsan")] });
  render(<RouterProvider router={router} />);
  const origin = router.state.location.key;
  fireEvent.click(await screen.findByRole("link", { name: "남산 게임하러 가기" }));
  const list = await screen.findByRole("region", { name: "남산" });
  fireEvent.click(within(list).getByRole("link", { name: /1-2 남산 돈까스/ }));
  fireEvent.click(await screen.findByRole("button", { name: "시작하기" }));
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-2 미니게임");
  const state = router.state.location.state;
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow, origin: "null", data: { type: "arcade:playing", code: "1-2" },
    }));
  });
  await waitFor(() => expect(router.state.location.pathname).toBe(href.play("1-2")));
  expect(router.state.location.state).toEqual(state);
  expect(screen.getByTitle("1-2 미니게임")).toBe(frame);
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow, origin: "null",
      data: { type: "arcade:finish", code: "1-2", stars: 0, score: 10, unit: "점" },
    }));
  });
  fireEvent.click(await screen.findByText("다시 하기"));
  const retry = await screen.findByTitle<HTMLIFrameElement>("1-2 미니게임");
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      source: retry.contentWindow, origin: "null", data: { type: "arcade:exit", code: "1-2" },
    }));
  });
  await screen.findByRole("heading", { name: "남산" });
  expect(router.state.location).toMatchObject({ key: origin, pathname: href.district("namsan") });
  router.dispose();
});

it("첫 게임의 성공을 카드와 목록에 반영하고 같은 장소의 잠금을 해제한다", async () => {
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [href.districtPlaces("namsan")],
  });
  render(<RouterProvider router={router} />);
  expect(screen.getByText("열린 곳 23 / 29")).toBeTruthy();
  fireEvent.click(await findListed(/나무 사이로/));
  fireEvent.click(await screen.findByText("게임으로 열기"));
  expect(await screen.findByRole("img", { name: /별 1개를 받으면/ })).toBeTruthy();
  expect(screen.getByRole("img", { name: /별 3개를 받으면/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "시작하기" }));
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-1 미니게임");
  expect(router.state.location.pathname).toBe(href.tutorial("1-1"));
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        source: frame.contentWindow,
        origin: "null",
        data: { type: "arcade:finish", code: "1-1", score: 420, unit: "m", stars: 2 },
      }),
    );
  });
  expect(await screen.findByLabelText("이번 기록 420m")).toBeTruthy();
  expect(router.state.location.state?.secretPin).toBe("jamdubong");
  expect(screen.getByText("240m 더 가면 별 3개!")).toBeTruthy();
  fireEvent.click(screen.getByLabelText(/근처 여행지/, { selector: "summary" }));
  const nearby = within(await screen.findByRole("navigation", { name: "근처 여행지" }));
  expect(nearby.getByRole("link", { name: /잠두봉 포토아일랜드/ }).getAttribute("href")).toBe(
    href.place("jamdubong"),
  );
  expect(nearby.getByRole("link", { name: /소요쉼터/ }).getAttribute("target")).toBe("_blank");
  fireEvent.click(await screen.findByText("카드 받기"));
  // 카드가 나오는 동안 한 번 누르면 바로 다 보인다.
  fireEvent.click(await screen.findByRole("heading", { name: /카드 \d장을 받았어요/ }));
  expect(await screen.findByText("자물쇠")).toBeTruthy();
  expect(screen.getByText("잠두봉 포토아일랜드")).toBeTruthy();
  expect(screen.queryByText("일미집")).toBeNull();
  fireEvent.click(screen.getByText("숨은 명소가 열렸어요!"));
  const found = within(await screen.findByLabelText("새로 열린 명소", {}, { timeout: 3000 }));
  expect(router.state.location.search).toBe("");
  const revealPin = screen.getByLabelText("지도 영역").querySelector(".sm-pin[data-reveal=true]")!;
  expect(revealPin.querySelector("img")).toBeTruthy();
  fireEvent.click(found.getByRole("button", { name: "잠두봉 포토아일랜드" }));
  expect(await screen.findByText("가는 법")).toBeTruthy();
  // 돌아오면 개방 효과를 다시 틀지 않고 요약을 보여 준다.
  fireEvent.click(screen.getByRole("button", { name: "뒤로" }));
  expect(await screen.findByLabelText("장소 요약")).toBeTruthy();
  expect(screen.queryByLabelText("새로 열린 명소")).toBeNull();
  await act(() => router.navigate(href.districtPlaces("namsan")));
  expect(await screen.findByText("열린 곳 24 / 29")).toBeTruthy();
  router.dispose();
});

it("1-1 재도전으로 별 3개를 처음 얻으면 감자탕집만 추가 개방하고 중복 보상을 주지 않는다", async () => {
  const { games } = await import("../src/features/games");
  const { finish } = await import("../src/features/progress");
  finish(games[0], "retry-first", { stars: 1, score: 300, unit: "m" });
  finish(games[0], "retry-three", { stars: 3, score: 720, unit: "m" });
  const router = createMemoryRouter(createSeoulRoutes(), {
    initialEntries: [href.result("retry-three")],
  });
  render(<RouterProvider router={router} />);
  fireEvent.click(await screen.findByText("지도에서 보기"));
  expect((await screen.findByLabelText("새로 열린 명소", {}, { timeout: 3000 })).textContent).toContain("일미집");
  await act(() => router.navigate(href.districtPlaces("namsan")));
  expect(screen.getByText("열린 곳 25 / 29")).toBeTruthy();
  router.dispose();
});

it("잠긴 다산성곽길은 힌트로 검색하고 1-2 성공 뒤에만 개방 핀과 상세를 볼 수 있다", async () => {
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [paths.discover] });
  render(<RouterProvider router={router} />);
  const map = () => within(screen.getByLabelText("지도 영역"));
  await screen.findByLabelText("지도 영역");
  expect(map().queryByLabelText(/옛 성곽을 따라 걷는|다산성곽길/)).toBeNull();
  fireEvent.change(screen.getByLabelText("장소 검색"), { target: { value: "옛 성곽을 따라 걷는" } });
  fireEvent.submit(screen.getByLabelText<HTMLInputElement>("장소 검색").form!);
  const results = within(await screen.findByLabelText("검색 결과"));
  fireEvent.click(results.getByRole("button", { name: /옛 성곽을 따라 걷는/ }));
  fireEvent.click(await screen.findByText("게임으로 열기"));
  expect(await screen.findByText("1-2 남산 돈까스", { selector: "h1" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "잠긴 명소, 별 1개를 받으면 열려요" })).toBeTruthy();
  expect(screen.queryByText("다산성곽길")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "시작하기" }));
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-2 미니게임");
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow, origin: "null",
      data: { type: "arcade:finish", code: "1-2", score: 3000, unit: "점", stars: 1 },
    }));
  });
  fireEvent.click(await screen.findByText("카드 받기"));
  // 카드가 나오는 동안 한 번 누르면 바로 다 보인다.
  fireEvent.click(await screen.findByRole("heading", { name: /카드 \d장을 받았어요/ }));
  const reveal = await screen.findByText("숨은 명소가 열렸어요!");
  expect(router.state.location.state?.secretPin).toBe("dasan");
  fireEvent.click(reveal);
  const found = within(await screen.findByLabelText("새로 열린 명소", {}, { timeout: 3000 }));
  expect((await map().findByLabelText("다산성곽길")).getAttribute("data-reveal")).toBe("true");
  fireEvent.click(found.getByRole("button", { name: "다산성곽길" }));
  expect(await screen.findByText("가는 법")).toBeTruthy();
  expect(screen.getByText("포포의 팁")).toBeTruthy();
  router.dispose();
});

it("실패음은 게임 프레임이 사라진 뒤 끝까지 예약하고 재도전과 기록 재방문에는 남기지 않는다", async ({ onTestFinished }) => {
  onTestFinished(() => { vi.restoreAllMocks(); });
  const disconnect = vi.fn();
  const context = Object.assign(new EventTarget(), {
    state: "running", currentTime: 0, createGain: () => ({ connect() {}, disconnect }),
  });
  vi.spyOn(audio, "wakeSound").mockReturnValue(context as unknown as AudioContext);
  const play = vi.spyOn(audio, "playSound").mockImplementation(() => {});
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [href.play("1-1")] });
  render(<RouterProvider router={router} />);
  const frame = await screen.findByTitle<HTMLIFrameElement>("1-1 미니게임");
  act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow, origin: "null",
      data: { type: "arcade:finish", code: "1-1", stars: 0, score: 10, unit: "m" },
    }));
  });
  const retry = await screen.findByText("다시 하기");
  const result = router.state.location;
  expect(frame.isConnected).toBe(false);
  expect(play).toHaveBeenCalledTimes(18);
  const ends = play.mock.calls.map(([, , sound]) => sound.at + sound.length);
  expect(Math.max(...ends)).toBeCloseTo(1.98);
  expect(disconnect).not.toHaveBeenCalled();
  fireEvent.click(retry);
  await screen.findByTitle("1-1 미니게임");
  expect(disconnect).toHaveBeenCalledOnce();
  play.mockClear();
  await act(() => router.navigate(result.pathname, { replace: true }));
  await screen.findByText("다시 하기");
  expect(play).not.toHaveBeenCalled();
  router.dispose();
});
