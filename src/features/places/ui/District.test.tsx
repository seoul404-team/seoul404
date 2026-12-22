// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, expect, it } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { areas, places } from "../data/catalog";
import { title } from "../model/place";
import { District } from "./District";

afterEach(cleanup);

const images = new Set(Object.keys(import.meta.glob("/public/v8/{travel,places}/*.webp")));

it.each(areas)("%s 동네 표지는 해당 동네의 원화나 공개 장소 사진을 사용한다", (area) => {
  const router = createMemoryRouter([{ path: "/", element: <District area={area} /> }]);
  const { container } = render(<RouterProvider router={router} />);
  const src = container.querySelector(".tv-cover > img")?.getAttribute("src");
  expect(images.has("/public" + src)).toBe(true);
  if (area === "namsan") expect(src).toBe("/v8/travel/namsan.webp");
  else if (area === "mangwon") expect(src).toBe("/v8/travel/market.webp");
  else expect(places.some((p) => p.area === area && !p.game && p.cover === src)).toBe(true);

  const scroll = container.querySelector(".tv-district-scroll")!;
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
