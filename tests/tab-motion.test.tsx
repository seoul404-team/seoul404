// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { Shell } from "../src/app/layouts/Shell";
import { paths } from "../src/shared/navigation/paths";

HTMLElement.prototype.scrollTo = () => {};
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function visitTabs(reducedMotion = false) {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  const router = createMemoryRouter(
    [{ Component: Shell, children: [{ path: "*", element: <div /> }] }],
    { initialEntries: [paths.base] },
  );
  const { container } = render(<RouterProvider router={router} />);
  const indicator = container.querySelector<HTMLElement>(".v-tab-indicator")!;
  return { router, indicator };
}

it("빠르게 탭을 바꾸면 마지막 선택에서 240ms 이동과 1ms 대기 후 정착한다", async () => {
  const { router, indicator } = visitTabs();
  expect(indicator.dataset).toMatchObject({ page: "base", moving: "false" });
  await act(() => router.navigate(paths.collection));
  expect(indicator.dataset).toMatchObject({ page: "collection", moving: "true" });
  act(() => { vi.advanceTimersByTime(120); });
  await act(() => router.navigate(paths.my));
  act(() => { vi.advanceTimersByTime(240); });
  expect(indicator.dataset).toMatchObject({ page: "my", moving: "true" });
  act(() => { vi.advanceTimersByTime(1); });
  expect(indicator.dataset.moving).toBe("false");
  await act(() => router.navigate(paths.passport));
  expect(indicator.dataset).toMatchObject({ page: "my", moving: "false" });
  router.dispose();
});

it("동작 줄이기 설정에서는 새 탭 표시를 바로 정착시킨다", async () => {
  const { router, indicator } = visitTabs(true);
  await act(() => router.navigate(paths.discover));
  expect(indicator.dataset).toMatchObject({ page: "discover", moving: "false" });
  router.dispose();
});
