// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PlaceImage } from "./PlaceImage";
import { placeArtSrc, placePlaceholder } from "../data/catalog";

afterEach(cleanup);

it("원화 요청 실패 시 같은 장소의 썸네일, 그다음 장소 핀으로 대체한다", () => {
  const { container } = render(
    <PlaceImage src="/v8/travel/market.webp" fallback="/v8/pixels/market.webp" alt="" />,
  );
  const img = container.querySelector("img")!;
  expect(img.dataset.art).toBe("/v8/travel/market.webp");
  expect(img.getAttribute("src")).toBe(placeArtSrc("/v8/travel/market.webp"));
  fireEvent.error(img);
  expect(img.getAttribute("src")).toBe(placeArtSrc("/v8/pixels/market.webp"));
  fireEvent.error(img);
  expect(img.getAttribute("src")).toBe(placePlaceholder);
  expect(img.dataset.placeholder).toBe("true");
  fireEvent.error(img);
  expect(img.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
  expect(img.dataset.placeholder).toBe("true");
});
