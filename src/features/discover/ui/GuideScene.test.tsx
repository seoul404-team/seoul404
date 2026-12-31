// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { popoColors } from "../../../shared/assets/popo";
import { GuideScene } from "./GuideScene";

const game = vi.hoisted(() => ({ state: { color: 0 } }));
vi.mock("../../progress", () => ({ useGameStore: () => game }));
afterEach(cleanup);

it("가이드의 포포와 화살표는 고른 색으로 바뀌고 눈동자와 돋보기는 그대로다", () => {
  const fills = () => [...document.querySelectorAll("svg path")].map(path => path.getAttribute("fill"));
  const { rerender } = render(<GuideScene id="locker" step={1} moving />);
  for (const [color, popo] of popoColors.entries()) {
    game.state = { color };
    rerender(<GuideScene id="locker" step={1} moving />);
    expect(fills()).toEqual([color ? "#1c1c1e" : "none", popo.body, popo.ears, popo.feet, "#faf9fa", "#000", "#cfcfcf", "#9d9d9d", "#707070",
      "#000", popo.glow, "#000", popo.glow]);
  }
});
