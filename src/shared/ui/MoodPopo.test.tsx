// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { popoColors } from "../assets/popo";
import { MoodPopo } from "./MoodPopo";

afterEach(cleanup);

it("결과 화면의 포포가 고른 색을 따르고, 검정만 흰 테두리를 쓴다", () => {
  for (const mood of ["happy", "calm", "sad", "tilt", "wink"] as const) {
    popoColors.forEach((popo, color) => {
      const { container, unmount } = render(<MoodPopo mood={mood} color={color} />);
      const [outline, body, ears] = [...container.querySelectorAll("path")].map(path => path.getAttribute("fill"));
      expect(outline).toBe(color ? "#1c1c1e" : "#fff");
      expect(body).toBe(color ? popo.body : "#1c1c1e");
      expect(ears).toBe(popo.ears);
      unmount();
    });
  }
});
