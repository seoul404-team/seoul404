// @vitest-environment jsdom
import "../../../../tests/explorationSession";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { areas, places } from "../data/catalog";
import { hiddenTitles } from "../data/hiddenTitles";
import { getPlacePhoto } from "../data/photos";
import { title } from "../model/place";
import { District } from "./District";

vi.mock("../data/photos", () => ({
  cachedPhoto: vi.fn(), subscribePhoto: () => () => {}, getPlacePhoto: vi.fn(async () => new Blob(["webp"])),
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const covers: Record<string, string> = {
  namsan: "tower", mangwon: "market", gangnam: "starfield", seongsu: "forest", euljiro: "euljiro-27",
};

it.each(areas)("%s 동네는 실사 표지와 장소, 숨은 명소, 게임 버튼을 보여 준다", async (area) => {
  const router = createMemoryRouter([{ path: "/", element: <District area={area} /> }]);
  const { container } = render(<RouterProvider router={router} />);
  expect(getPlacePhoto).toHaveBeenCalledWith(covers[area]);
  expect(places.find(p => p.id === covers[area])).toMatchObject({ area, game: undefined });
  const rows = places.filter(p => p.area === area);
  expect(screen.getByRole("heading", { name: title(area), level: 1 })).toBeTruthy();
  expect(screen.getByText(`열린 곳 ${rows.filter(p => !p.game).length} / ${rows.length}`)).toBeTruthy();
  expect(screen.getByRole("link", { name: /^유명한 곳 \d+$/ }).getAttribute("href")).toBe(href.districtPlaces(area));
  expect(screen.getByRole("link", { name: title(area) + " 게임하러 가기" }).getAttribute("href")).toBe(paths.gameList);
  for (const place of rows) {
    const card = container.querySelector(`[data-place="${place.id}"]`)!;
    expect(card.getAttribute("href")).toBe(href.place(place.id));
    expect(card.getAttribute("data-locked")).toBe(String(!!place.game));
    expect(card.querySelector("strong")?.textContent).toBe(place.game ? hiddenTitles[place.id] : place.name);
    if (place.game) expect(getPlacePhoto).not.toHaveBeenCalledWith(place.id);
  }
  router.dispose();
});

it("숨은 명소 30곳의 짧은 제목은 12자 이하이며 장소 이름을 드러내지 않는다", () => {
  const hidden = places.filter(p => p.game);
  expect(Object.keys(hiddenTitles).sort()).toEqual(hidden.map(p => p.id).sort());
  for (const p of hidden) {
    expect(hiddenTitles[p.id].length, p.id).toBeLessThanOrEqual(12);
    expect(hiddenTitles[p.id]).not.toContain(p.name);
  }
});

it("열린 장소와 표지에는 사진을 받기 전에도 도트 그림이 없다", () => {
  const router = createMemoryRouter([{ path: "/", element: <District area="gangnam" /> }]);
  const { container } = render(<RouterProvider router={router} />);
  expect(container.querySelector('[data-image-kind="pixel"], [data-image-kind="illustration"]')).toBeNull();
  router.dispose();
});

it("사진을 받지 못해도 표지와 열린 장소에 도트 그림을 대신 표시하지 않는다", async () => {
  vi.stubGlobal("placeGallery", { staticPhotos: {} });
  vi.mocked(getPlacePhoto).mockResolvedValue(undefined);
  const router = createMemoryRouter([{ path: "/", element: <District area="gangnam" /> }]);
  const { container } = render(<RouterProvider router={router} />);
  await vi.waitFor(() => {
    expect(getPlacePhoto).toHaveBeenCalledWith("coex");
    expect(container.querySelector("header img")).toBeNull();
    expect(container.querySelector('[data-place="coex"] img')).toBeNull();
  });
  expect(container.querySelector('[data-image-kind="pixel"]')).toBeNull();
  expect(container.querySelector('[data-locked="true"] img')).toBeTruthy();
  expect(container.querySelector('[data-place][data-locked="false"] small')).toBeNull();
  router.dispose();
});

it("표지를 지나 내리면 상단 바에 동네 이름이 나온다", () => {
  const router = createMemoryRouter([{ path: "/", element: <District area="gangnam" /> }]);
  const { container } = render(<RouterProvider router={router} />);
  const scroll = container.querySelector('[data-restore-scroll="district"]')!;
  expect(screen.getAllByText("강남")).toHaveLength(1);
  scroll.scrollTop = 300;
  fireEvent.scroll(scroll);
  expect(screen.getAllByText("강남")).toHaveLength(2);
  router.dispose();
});
