// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { places, placePlaceholder } from "../data/catalog";
import { PlacePhoto, PlaceVisual } from "./PlacePhoto";
import { Thumb } from "./PlaceRow";
import { getPlacePhoto } from "../data/photos";

vi.mock("../data/photos", () => ({
  getPlacePhoto: vi.fn(async () => new Blob(["photo"], { type: "image/webp" })),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it("실사만 Storage에서 가져오고 화면을 떠날 때 임시 URL을 해제한다", async () => {
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = () => "blob:hotteok";
    static revokeObjectURL = revokeObjectURL;
  });
  const { container, unmount } = render(<PlacePhoto placeId="hotteok" alt="" />);
  await waitFor(() => expect(container.querySelector("img")?.getAttribute("src")).toBe("blob:hotteok"));
  expect(getPlacePhoto).toHaveBeenCalledWith("hotteok");
  const image = container.querySelector("img")!;
  expect(image.dataset.imageKind).toBe("photo");
  fireEvent.error(image);
  expect(image.getAttribute("src")).toBe("/v8/places/hotteok.webp");
  unmount();
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:hotteok");
});

it("망원시장 시안용 원화는 사진 요청 없이 그대로 렌더링한다", () => {
  const place = places.find((p) => p.id === "market")!;
  const { container } = render(<PlaceVisual place={place} src="/v8/travel/market.webp" alt="" />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe("/v8/travel/market.webp");
  expect(container.querySelector("img")?.dataset.imageKind).toBe("illustration");
  expect(getPlacePhoto).not.toHaveBeenCalled();
});

it("잠긴 장소의 썸네일에서 실제 사진을 요청하지 않는다", () => {
  const place = places.find((p) => p.game)!;
  const { container } = render(<Thumb place={place} locked />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe(place.lockedThumb ?? placePlaceholder);
  expect(getPlacePhoto).not.toHaveBeenCalled();
});

it("장소 목록의 모든 썸네일은 실사 서명 요청 없이 픽셀 아이콘으로 표시한다", () => {
  const { container } = render(<>{places.map((p) => <Thumb key={p.id} place={p} locked={false} />)}</>);
  expect(container.querySelectorAll('img[data-image-kind="pixel"]')).toHaveLength(places.length);
  expect(getPlacePhoto).not.toHaveBeenCalled();
});
