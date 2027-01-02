// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { compile } from "sass";
import { expect, it } from "vitest";
import { LoadingMark } from "./LoadingMark";

it("시작 로고를 화면 안에서 가운데 정렬하고 원본 비율을 유지한다", () => {
  const style = document.createElement("style");
  style.textContent = compile("src/app/styles/common.scss").css;
  document.head.append(style);
  const view = render(<LoadingMark />);
  try {
    const image = view.getByAltText("SEOUL404");
    const frame = getComputedStyle(image.closest("picture")!);
    expect(frame.display).toBe("flex");
    expect(frame.alignItems).toBe("center");
    expect(frame.justifyContent).toBe("center");
    const mark = getComputedStyle(image);
    expect(mark.maxHeight).toBe("100%");
    expect(mark.maxWidth).toBe("100%");
    expect(mark.objectFit).toBe("contain");
  } finally {
    view.unmount();
    style.remove();
  }
});
