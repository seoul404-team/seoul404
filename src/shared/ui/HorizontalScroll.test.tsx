// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HorizontalScroll } from "./HorizontalScroll";

afterEach(cleanup);

function setup() {
  const click = vi.fn();
  render(
    <HorizontalScroll as="nav" aria-label="가로 목록">
      <button onClick={click}>마지막 태그</button>
    </HorizontalScroll>,
  );
  const strip = screen.getByRole("navigation");
  const item = screen.getByRole("button");
  Object.defineProperties(strip, {
    scrollWidth: { value: 620 },
    clientWidth: { value: 430 },
    offsetWidth: { value: 430 },
  });
  vi.spyOn(strip, "getBoundingClientRect").mockReturnValue({ width: 344 } as DOMRect);
  return { click, strip, item };
}

const pointer = { pointerType: "mouse", pointerId: 1, button: 0, clientX: 300, clientY: 40 };

it("축소된 앱에서 드래그는 가로로 움직이고 링크나 태그를 선택하지 않는다", () => {
  const { click, strip, item } = setup();
  fireEvent.pointerDown(item, pointer);
  fireEvent.pointerMove(strip, { ...pointer, clientX: 220 });
  expect(strip.scrollLeft).toBeCloseTo(100);
  expect(strip.dataset.dragging).toBe("true");
  fireEvent.pointerUp(strip, { ...pointer, clientX: 220 });
  expect(strip.dataset.dragging).toBeUndefined();
  fireEvent.click(item, { detail: 1 });
  expect(click).not.toHaveBeenCalled();

  fireEvent.pointerDown(item, pointer);
  fireEvent.pointerUp(item, pointer);
  fireEvent.click(item, { detail: 1 });
  expect(click).toHaveBeenCalledTimes(1);
});

it("세로 움직임과 터치 스크롤을 가로 드래그로 가로채지 않는다", () => {
  const { strip, item } = setup();
  fireEvent.pointerDown(item, pointer);
  fireEvent.pointerMove(strip, { ...pointer, clientX: 290, clientY: 90 });
  expect(strip.scrollLeft).toBe(0);
  fireEvent.pointerUp(strip, pointer);

  fireEvent.pointerDown(item, { ...pointer, pointerType: "touch" });
  fireEvent.pointerMove(strip, { ...pointer, pointerType: "touch", clientX: 210 });
  expect(strip.scrollLeft).toBe(0);
  expect(strip.dataset.dragging).toBeUndefined();
});
