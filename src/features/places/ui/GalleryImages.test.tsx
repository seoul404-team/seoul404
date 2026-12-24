// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GalleryImages } from "./GalleryImages";
import { byId } from "../model/place";
import { galleryImages, type GalleryImage } from "../data/galleryImages";

vi.mock("../data/galleryImages", () => ({ galleryImages: vi.fn() }));
afterEach(cleanup);

it("지도에서 장소를 바꾸면 늦은 응답을 버리고 현재 장소의 여러 장만 지연 로딩한다", async () => {
  let previous!: (images: GalleryImage[]) => void;
  vi.mocked(galleryImages).mockReturnValueOnce(new Promise(resolve => { previous = resolve; }))
    .mockResolvedValueOnce(["gate", "street"].map(path => ({ path, url: "/" + path + ".webp" })));
  const tower = byId("tower")!;
  const market = byId("market")!;
  const view = render(<GalleryImages place={tower} inline />);
  view.rerender(<GalleryImages place={market} inline />);
  const images = await screen.findAllByRole("img");
  expect(images.map(image => image.getAttribute("src"))).toEqual(["/gate.webp", "/street.webp"]);
  expect(images.every(image => image.getAttribute("loading") === "lazy")).toBe(true);
  await act(async () => previous([{ path: "tower", url: "/old.webp" }]));
  expect(screen.queryByAltText(tower.name + " 사진 2")).toBeNull();
  expect(screen.getAllByRole("img")).toHaveLength(2);
});
