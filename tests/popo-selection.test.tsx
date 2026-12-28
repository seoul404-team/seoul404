// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { Shell } from "../src/app/layouts/Shell";
import { useGameStore } from "../src/features/progress";
import { popoColors } from "../src/shared/assets/popo";

HTMLElement.prototype.scrollTo = () => {};
afterEach(cleanup);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

it.each(popoColors)("$name 포포 색으로 드래그해도 글자를 읽을 수 있다", ({ mark, marked }) => {
  const [dark, light] = [luminance(mark), luminance(marked)].sort((a, b) => a - b);
  expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
});

it("프로필에서 고른 색을 앱 전체의 드래그 색으로 내려 준다", () => {
  let choose!: (color: number) => void;
  function Page() {
    const { update } = useGameStore();
    choose = (color) => update({ color });
    return null;
  }
  const router = createMemoryRouter([{ Component: Shell, children: [{ path: "*", element: <Page /> }] }]);
  const { container } = render(<RouterProvider router={router} />);
  const shell = container.querySelector<HTMLElement>(".app-shell")!;
  popoColors.forEach(({ mark, marked }, index) => {
    act(() => choose(index));
    expect(shell.style.getPropertyValue("--popo-mark")).toBe(mark);
    expect(shell.style.getPropertyValue("--popo-marked")).toBe(marked);
  });
  router.dispose();
});
