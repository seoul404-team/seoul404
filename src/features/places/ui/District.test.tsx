// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { areas, places, placeArtSrc } from "../data/catalog";
import { districtPhotos } from "../data/photoIntent";
import { getPlacePhoto } from "../data/photos";
import { title } from "../model/place";
import { District } from "./District";

vi.mock("../data/photos", () => ({ cachedPhoto: vi.fn(), getPlacePhoto: vi.fn(async () => new Blob(["webp"])) }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each(areas)("%s 동네 표지는 해당 동네의 원화나 공개 장소 사진을 사용한다", async (area) => {
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = () => "blob:" + area;
    static revokeObjectURL = vi.fn();
  });
  const router = createMemoryRouter([{ path: "/", element: <District area={area} /> }]);
  const { container } = render(<RouterProvider router={router} />);
  const cover = container.querySelector<HTMLImageElement>(".tv-cover > img")!;
  const src = cover.getAttribute("src");
  expect([cover.width, cover.height]).toEqual([430, 310]);
  expect(cover.getAttribute("fetchpriority")).toBe("high");
  const id = districtPhotos[area];
  if (id) {
    expect(places.find((p) => p.id === id)).toMatchObject({ area, game: undefined });
    expect(src).toBeNull();
    expect(getPlacePhoto).toHaveBeenCalledExactlyOnceWith(id);
    await waitFor(() => expect(cover.getAttribute("src")).toBe("blob:" + area));
    expect(container.querySelector(".tv-cover > img")).toBe(cover);
  } else {
    expect(getPlacePhoto).not.toHaveBeenCalled();
    expect(src).toBe(placeArtSrc(area === "namsan" ? "/v8/travel/namsan.webp" : "/v8/travel/market.webp"));
  }

  const scroll = container.querySelector(".tv-district-scroll")!;
  const gallery = scroll.querySelectorAll<HTMLImageElement>(".tv-gallery img");
  const visible = area === "mangwon" ? 3 : 4;
  expect(gallery.length).toBeGreaterThan(visible);
  gallery.forEach((image, index) => {
    expect(image.getAttribute("loading")).toBe(index < visible ? "eager" : "lazy");
    expect([image.width, image.height]).toEqual(area === "mangwon" ? [142, 124] : [112, 112]);
  });
  const bar = screen.getByRole("progressbar", { name: title(area) + " 열린 곳" });
  const rows = places.filter((p) => p.area === area);
  expect(bar.getAttribute("aria-valuenow")).toBe(String(rows.filter((p) => !p.game).length));
  expect(bar.getAttribute("aria-valuemax")).toBe(String(rows.length));
  expect(scroll.querySelector(".tv-title .tv-next")?.closest("a")?.getAttribute("href")).toBe(paths.placeList);
  const action = screen.getByRole("link", { name: title(area) + " 게임하러 가기" });
  expect(action.getAttribute("href")).toBe(paths.gameList);
  expect(scroll.contains(action)).toBe(false);
  expect(scroll.contains(container.querySelector(".tv-cover"))).toBe(false);
  expect(scroll.contains(screen.getByRole("heading", { name: title(area), level: 1 }))).toBe(true);
  expect(scroll.classList.contains("tv-surface")).toBe(true);
  expect(scroll.getAttribute("data-restore-scroll")).toBe("district");
  for (const place of places.filter((p) => p.area === area && !p.game)) {
    const card = scroll.querySelector(`[data-place="${place.id}"]`);
    expect(card?.textContent).toBe(place.name);
    expect(card?.getAttribute("href")).toBe(href.place(place.id));
  }
  router.dispose();
});

it("화면에 머문 실사 링크 중 두 곳만 준비하고 이동하면 예약을 해제한다", () => {
  vi.useFakeTimers();
  let notify!: (entries: { target: Element; intersectionRatio: number }[]) => void;
  const observe = vi.fn();
  const disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: typeof notify) { notify = cb; }
    observe = observe;
    unobserve = vi.fn();
    disconnect = disconnect;
  });
  try {
    const router = createMemoryRouter([{ path: "/", element: <District area="mangwon" /> }]);
    const { unmount } = render(<RouterProvider router={router} />);
    const targets: HTMLElement[] = observe.mock.calls.map(([link]) => link);
    expect(targets.length).toBeGreaterThan(3);
    expect(targets.some((link) => link.dataset.place === "market")).toBe(false);
    notify(targets.map((target) => ({ target, intersectionRatio: 1 })));
    notify([{ target: targets[0], intersectionRatio: 0 }]);
    expect(getPlacePhoto).not.toHaveBeenCalled();
    vi.advanceTimersByTime(201);
    expect(vi.mocked(getPlacePhoto).mock.calls).toEqual(targets.slice(1, 3).map((link) => [link.dataset.place]));
    unmount();
    expect(disconnect).toHaveBeenCalled();
    router.dispose();
  } finally {
    vi.useRealTimers();
  }
});
