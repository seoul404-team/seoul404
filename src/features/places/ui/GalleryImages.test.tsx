// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GalleryImages } from "./GalleryImages";
import { byId } from "../model/place";
import { galleryPaths } from "../data/galleryImages";
import { galleryPhoto } from "../data/photos";

vi.mock("../data/galleryImages", () => ({ galleryPaths: vi.fn() }));
vi.mock("../data/photos", () => ({ galleryPhoto: vi.fn(), evictPhoto: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const photo = () => new Blob(["photo"], { type: "image/webp" });

it("장소를 바꾸면 이전 목록 응답을 버리고 현재 장소의 사진만 연다", async () => {
  let previous!: (paths: string[]) => void;
  vi.mocked(galleryPaths).mockReturnValueOnce(new Promise(resolve => { previous = resolve; }))
    .mockResolvedValueOnce(["market/gate.webp", "market/street.webp"]);
  vi.mocked(galleryPhoto).mockImplementation(async () => photo());
  const tower = byId("tower")!;
  const market = byId("market")!;
  const view = render(<GalleryImages place={tower} inline />);
  view.rerender(<GalleryImages place={market} inline />);
  expect(await screen.findByAltText(market.name + " 사진 3")).toBeTruthy();
  await act(async () => previous(["tower/old.webp"]));
  expect(screen.queryByAltText(tower.name + " 사진 2")).toBeNull();
  expect(vi.mocked(galleryPhoto).mock.calls.flat()).toEqual(["market/gate.webp", "market/street.webp"]);
});

it("앞의 두 장부터 받고 뒤 사진은 스크롤 영역에 가까워질 때 받는다", async () => {
  let show!: () => void;
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) {
      show = () => callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    observe() {}
    disconnect() {}
  });
  const paths = ["tower/first.webp", "tower/second.webp", "tower/third.webp"];
  vi.mocked(galleryPaths).mockResolvedValue(paths);
  vi.mocked(galleryPhoto).mockImplementation(async () => photo());
  const tower = byId("tower")!;
  render(<GalleryImages place={tower} />);
  expect(await screen.findByAltText(tower.name + " 사진 3")).toBeTruthy();
  expect(vi.mocked(galleryPhoto).mock.calls.flat()).toEqual(paths.slice(0, 2));
  act(show);
  expect(await screen.findByAltText(tower.name + " 사진 4")).toBeTruthy();
  expect(vi.mocked(galleryPhoto).mock.calls.flat()).toEqual(paths);
});

it("한 장의 전송에 실패해도 다음 사진을 보여주고 연결이 복구되면 다시 받는다", async () => {
  vi.mocked(galleryPaths).mockResolvedValue(["tower/first.webp", "tower/second.webp"]);
  vi.mocked(galleryPhoto).mockResolvedValueOnce(undefined).mockImplementation(async () => photo());
  const tower = byId("tower")!;
  render(<GalleryImages place={tower} />);
  expect(await screen.findByAltText(tower.name + " 사진 3")).toBeTruthy();
  expect(screen.queryByAltText(tower.name + " 사진 2")).toBeNull();
  act(() => { window.dispatchEvent(new Event("online")); });
  expect(await screen.findByAltText(tower.name + " 사진 2")).toBeTruthy();
  expect(vi.mocked(galleryPhoto).mock.calls.flat()).toEqual(["tower/first.webp", "tower/second.webp", "tower/first.webp"]);
});
