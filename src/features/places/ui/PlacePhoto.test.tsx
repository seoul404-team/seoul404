// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { placeArtSrc, places, placePlaceholder } from "../data/catalog";
import { PlacePhoto, PlaceVisual } from "./PlacePhoto";
import { previewIntent } from "../data/photoIntent";
import { Thumb } from "./PlaceRow";
import { cachedPhoto, getPlacePhoto, subscribePhoto } from "../data/photos";

vi.mock("../data/photos", () => ({
  cachedPhoto: vi.fn(),
  evictPhoto: vi.fn(),
  subscribePhoto: vi.fn(() => () => {}),
  getPlacePhoto: vi.fn(async () => new Blob(["photo"], { type: "image/webp" })),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it("테스트 브라우저의 실제 Object URL을 통해 응답의 사진 바이트를 읽을 수 있다", async () => {
  const blob = await new Response(new Uint8Array([1, 2, 3]), { headers: { "Content-Type": "image/webp" } }).blob();
  vi.mocked(getPlacePhoto).mockResolvedValueOnce(blob);
  const { container, unmount } = render(<PlacePhoto placeId="market" alt="망원시장 사진" />);
  const img = container.querySelector("img")!;
  await waitFor(() => expect(img.src).toMatch(/^blob:/));
  const url = img.src;
  expect(new Uint8Array(await (await fetch(url)).arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  unmount();
  await expect(fetch(url)).rejects.toThrow();
});

it("실사만 Storage에서 가져오고 화면을 떠날 때 임시 URL을 해제한다", async () => {
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = () => "blob:hotteok";
    static revokeObjectURL = revokeObjectURL;
  });
  const { container, unmount } = render(<PlacePhoto placeId="hotteok" alt="" />);
  const first = container.querySelector("img")!;
  expect(first.hasAttribute("src")).toBe(false);
  await waitFor(() => expect(first.getAttribute("src")).toBe("blob:hotteok"));
  expect(container.querySelector("img")).toBe(first);
  expect(getPlacePhoto).toHaveBeenCalledWith("hotteok");
  const image = container.querySelector("img")!;
  expect(image.dataset.imageKind).toBe("photo");
  fireEvent.error(image);
  expect(image.getAttribute("src")).toBe(placePlaceholder);
  unmount();
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:hotteok");
});

it("망원시장 시안용 원화는 사진 요청 없이 그대로 렌더링한다", () => {
  const place = places.find((p) => p.id === "market")!;
  const { container } = render(<PlaceVisual place={place} src="/v8/travel/market.webp" alt="" />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe(placeArtSrc("/v8/travel/market.webp"));
  expect(container.querySelector("img")?.dataset.imageKind).toBe("illustration");
  expect(getPlacePhoto).not.toHaveBeenCalled();
});

it("잠긴 장소의 썸네일에서 실제 사진을 요청하지 않는다", () => {
  const place = places.find((p) => p.game)!;
  const { container } = render(<Thumb place={place} locked />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe(placeArtSrc(place.lockedThumb ?? placePlaceholder));
  expect(getPlacePhoto).not.toHaveBeenCalled();
});

it("장소 목록의 모든 썸네일은 실사 서명 요청 없이 픽셀 아이콘으로 표시한다", () => {
  const { container } = render(<>{places.map((p) => <Thumb key={p.id} place={p} locked={false} />)}</>);
  expect(container.querySelectorAll('img[data-image-kind="pixel"]')).toHaveLength(places.length);
  expect(getPlacePhoto).not.toHaveBeenCalled();
});

it("장소가 바뀐 뒤 늦게 도착한 사진이 다음 장소에 노출되지 않는다", async () => {
  let resolveFirst!: (blob: Blob) => void;
  vi.mocked(getPlacePhoto).mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve; }));
  const create = vi.fn(() => "blob:second");
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = create;
    static revokeObjectURL = vi.fn();
  });
  const { container, rerender } = render(<PlacePhoto placeId="coex" alt="" />);
  rerender(<PlacePhoto placeId="market" alt="" />);
  const current = container.querySelector("img")!;
  await waitFor(() => expect(current.getAttribute("src")).toBe("blob:second"));
  await act(async () => resolveFirst(new Blob(["stale"])));
  expect(create).toHaveBeenCalledTimes(1);
  expect(current.getAttribute("src")).toBe("blob:second");
});

it("도트 요약과 잠긴 장소는 미리 받지 않고 실사 장소를 선택할 때만 준비한다", () => {
  const place = (id: string) => places.find((p) => p.id === id)!;
  expect(previewIntent(place("market"))).toBeUndefined();
  expect(previewIntent(place("ilmi"), true)).toBeUndefined();
  const { getByText } = render(<a {...previewIntent(place("hotteok"))}>호떡</a>);
  expect(getPlacePhoto).not.toHaveBeenCalled();
  fireEvent.focus(getByText("호떡"));
  expect(getPlacePhoto).toHaveBeenCalledExactlyOnceWith("hotteok");
});

it("이미 받은 사진은 첫 페인트 전에 표시하고 Storage를 다시 요청하지 않는다", () => {
  vi.mocked(cachedPhoto).mockReturnValueOnce(new Blob(["cache"]));
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = () => "blob:cached";
    static revokeObjectURL = vi.fn();
  });
  const { container } = render(<PlacePhoto placeId="hotteok" alt="" />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe("blob:cached");
  expect(getPlacePhoto).not.toHaveBeenCalled();
});

it("응답을 기다릴 때는 핀도 실사도 요청하지 않고 실패가 확정될 때만 핀을 표시한다", async () => {
  vi.mocked(getPlacePhoto).mockResolvedValueOnce(undefined);
  const { container } = render(<PlacePhoto placeId="coex" alt="" />);
  const img = container.querySelector("img")!;
  expect(img.getAttribute("src")).toBeNull();
  await waitFor(() => expect(img.getAttribute("src")).toBe(placePlaceholder));
  expect(container.querySelector("img")).toBe(img);
});

it("손을 떼기 전에 사진을 요청하고 데이터 절약 모드에서는 선취를 생략한다", () => {
  const p = places.find((place) => place.id === "hotteok")!;
  const { getByText } = render(<a {...previewIntent(p)}>호떡</a>);
  const link = getByText("호떡");
  fireEvent.pointerDown(link, { pointerType: "touch", button: 0 });
  expect(getPlacePhoto).toHaveBeenCalledExactlyOnceWith(p.id);
  vi.stubGlobal("navigator", { connection: { saveData: true } });
  fireEvent.pointerDown(link, { pointerType: "touch", button: 0 });
  expect(getPlacePhoto).toHaveBeenCalledTimes(1);
});

it("열어 둔 화면에서 사진이 교체되고 이전 버전의 늦은 응답은 무시한다", async () => {
  const revoke = vi.fn();
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = (blob: Blob) => "blob:" + blob.size;
    static revokeObjectURL = revoke;
  });
  const { container, unmount } = render(<PlacePhoto placeId="tower" alt="" />);
  const img = container.querySelector("img")!;
  await waitFor(() => expect(img.getAttribute("src")).toBe("blob:5"));
  const refresh = vi.mocked(subscribePhoto).mock.calls.at(-1)![1];
  let resolve!: (blob: Blob) => void;
  vi.mocked(getPlacePhoto).mockReturnValueOnce(new Promise((done) => { resolve = done; }));
  act(() => refresh(false));
  vi.mocked(getPlacePhoto).mockResolvedValueOnce(new Blob(["new"]));
  await act(async () => refresh(false));
  await act(async () => resolve(new Blob(["late"])));
  expect(img.getAttribute("src")).toBe("blob:3");
  expect(revoke).toHaveBeenCalledWith("blob:5");
  vi.mocked(getPlacePhoto).mockResolvedValueOnce(undefined);
  await act(async () => refresh(false));
  expect(img.getAttribute("src")).toBe("blob:3");
  act(() => refresh(true));
  expect(img.getAttribute("src")).toBe(placePlaceholder);
  unmount();
  expect(revoke).toHaveBeenCalledWith("blob:3");
});
