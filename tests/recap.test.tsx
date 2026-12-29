// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
const key = "seoul404:local-v9:1";
const image = new File(["그림"], "서울404.png", { type: "image/png" });

beforeEach(() => {
  vi.resetModules();
  vi.doMock("../src/features/ending/model/drawing", async (original) => ({
    ...(await original<typeof import("../src/features/ending/model/drawing")>()),
    play: () => () => {},
    cardImage: async () => image,
  }));
  localStorage.setItem(key, JSON.stringify({ onboarded: true, gift: true, nickname: "서연", plays: { "1-2": 3 }, feats: { "1-2": 17 } }));
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(navigator, "canShare");
});

async function open(path: string) {
  const { createSeoulRoutes } = await import("../src/app/router");
  const router = createMemoryRouter(createSeoulRoutes(), { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  await waitFor(() => expect(router.state.initialized).toBe(true));
  return router;
}

it("눌러서 여섯 장을 넘기고 되돌아간다", async () => {
  await open(paths.recap);
  await screen.findByText(/포포가 상자 하나를/);
  for (const text of [/처음 받은 승차권/, /포포 여권이/, /남산 돈까스였어요/, /돈까스 암흑요리사예요/, /포포네컷/]) {
    fireEvent.click(screen.getByLabelText("다음"));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(text);
  }
  expect(screen.queryByLabelText("다음")).toBeNull();
  fireEvent.click(screen.getByLabelText("이전"));
  expect(screen.getByText("잘 맞는 여행자 · 비둘기 골목대장")).toBeTruthy();
});

it("예전 공유 주소는 포포네컷으로 열고, 공유를 마치면 히든 컬러를 입을 수 있다", async () => {
  const share = vi.fn().mockRejectedValueOnce(Object.assign(new Error(), { name: "AbortError" })).mockResolvedValue(undefined);
  Object.assign(navigator, { share, canShare: () => true });
  const router = await open(paths.share);
  await screen.findByText("포포네컷");
  expect(router.state.location.pathname).toBe(paths.recap);
  // 공유 창을 그냥 닫으면 주지 않는다.
  fireEvent.click(screen.getByText("공유"));
  await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
  await new Promise(done => setTimeout(done));
  expect(screen.queryByLabelText("캡슐 열기")).toBeNull();
  fireEvent.click(screen.getByText("공유"));
  fireEvent.click(await screen.findByLabelText("캡슐 열기"));
  expect(document.querySelector(".rc-fanfare i")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("확인하기"));
  fireEvent.click(screen.getByText("지금 바꾸기"));
  await waitFor(() => expect(router.state.location.pathname).toBe(paths.base));
  await waitFor(() => expect(JSON.parse(localStorage.getItem(key)!)).toMatchObject({ hiddenColor: true, color: 5 }));
});

it("히든 컬러는 받은 사람의 프로필에만 나온다", async () => {
  await open(paths.profile);
  await screen.findByLabelText("보라");
  expect(screen.queryByLabelText("민트")).toBeNull();
  cleanup();
  vi.resetModules();
  localStorage.setItem(key, JSON.stringify({ onboarded: true, gift: true, nickname: "서연", hiddenColor: true }));
  await open(paths.profile);
  expect(await screen.findByLabelText("민트")).toBeTruthy();
});
