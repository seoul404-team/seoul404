// @vitest-environment jsdom
import { cleanup, render, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { places, type Place } from "../../places";
import { PlaceMap } from "./PlaceMap";

vi.mock("./Tiles", () => ({ Tiles: () => null }));
vi.mock("./BuildingLayer", () => ({ BuildingLayer: () => null }));

afterEach(cleanup);

const missing = places.filter(place => place.visitOnHold && !place.game || ["mangwon-22", "mangwon-23"].includes(place.id));

it("좌표가 있는 모든 장소는 상세 지도의 보이는 영역 가운데에 선택한 핀으로 나온다", () => {
  const wrong = places.filter(place => !missing.includes(place)).filter(place => {
    const { container, unmount } = render(<PlaceMap place={place} overlap={24} />, { wrapper: MemoryRouter });
    const pins = [...container.querySelectorAll<HTMLElement>('.sm-pin[aria-pressed="true"]')];
    const [pin] = pins;
    const placed = pins.length === 1 && Math.abs(parseFloat(pin.style.left) - 215) < 2 &&
      Math.abs(parseFloat(pin.style.top) - 245) < 2 && !!pin.querySelector("small") && !pin.querySelector(".sm-pin-count");
    unmount();
    return !placed;
  });
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

it.each([[300, 1], [394, 0], [466, 0]])("본문이 지도를 %ipx 덮으면 선택한 핀은 %i개이고 화면이 멈추지 않는다", (overlap, count) => {
  const tower = places.find(({ id }) => id === "tower")!;
  const { container } = render(<PlaceMap place={tower} overlap={overlap} />, { wrapper: MemoryRouter });
  expect(container.querySelectorAll(".sm-pin[aria-pressed=\"true\"]")).toHaveLength(count);
});

it("좌표가 없는 장소는 다른 핀을 고르지 않고 위치 정보가 없다고 알린다", () => {
  expect(missing.length).toBeGreaterThan(0);
  for (const place of missing as Place[]) {
    const { container, unmount } = render(<PlaceMap place={place} overlap={24} />, { wrapper: MemoryRouter });
    expect(within(container).getByText("표시할 수 있는 위치 정보가 없어요")).toBeTruthy();
    expect(container.querySelector('.sm-pin[aria-pressed="true"]')).toBeNull();
    unmount();
  }
});
