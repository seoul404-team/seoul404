// @vitest-environment jsdom
import "../../../../tests/explorationSession";
import { cleanup, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, expect, it } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { byId } from "../../places";
import { Course } from "../pages/Course";
import { placeIcon } from "../ui/mapArt";
import { courseStops, type courses, rainStops, recommendations, walkingCourses } from "./courses";
import { publicPoints } from "./publicPoints";

afterEach(cleanup);

function openCourse(id: keyof typeof courses) {
  return render(
    createElement(
      MemoryRouter,
      { initialEntries: [href.course(id)] },
      createElement(Routes, null, createElement(Route, { path: paths.course, element: createElement(Course) })),
    ),
  ).container;
}

it("비 오는 날 추천은 실내 다섯 곳을 번호 없이 지도와 같은 아이콘으로 안내한다", () => {
  const course = openCourse("rain");
  const stops = courseStops("rain");
  expect(screen.getByText("코엑스").closest("a")?.getAttribute("href")).toBe(href.place("coex"));
  expect([...course.querySelectorAll("li strong")].map(el => el.textContent)).toEqual(stops.map(p => p.name));
  const art = (root: Element) => [...root.querySelectorAll<HTMLElement>(".theme-pixel")].map(el => el.dataset.icon);
  expect(art(course.querySelector("ul")!)).toEqual(stops.map(placeIcon));
  const map = screen.getByRole("group", { name: "코스 장소 위치" });
  expect(within(map).getAllByRole("link").map(pin => pin.getAttribute("aria-label"))).toEqual(stops.map(p => p.name));
  expect(art(map)).toEqual(stops.map(placeIcon));
  expect(map.querySelector("line")).toBeNull();
  expect(screen.getByText("강남 실내 5곳이에요")).toBeTruthy();
  expect(screen.getByText("강남 둘러보기").getAttribute("href")).toBe(href.district("gangnam"));
  expect(screen.queryByText("네이버지도 길찾기")).toBeNull();
});

it("모든 동네의 비 오는 날 장소는 그 동네의 열린 곳이고 지도에 찍힌다", () => {
  for (const [area, ids] of Object.entries(rainStops)) {
    const stops = courseStops("rain", area);
    expect(stops.map(p => p.id)).toEqual(ids);
    for (const place of stops) {
      expect(place).toMatchObject({ area, game: undefined, visitOnHold: false });
      expect(publicPoints.has(place.id)).toBe(true);
    }
  }
});

it("숨은 명소 추천은 해금 전 이름, 도착지, 외부 지도 링크를 노출하지 않는다", () => {
  const course = openCourse("hidden");
  const stops = courseStops("hidden");
  expect(stops).toHaveLength(6);
  for (const place of stops) {
    expect(place.area).toBe("euljiro");
    expect(place.game).toBeTruthy();
    expect(screen.getByText(place.hint).closest("a")?.getAttribute("href")).toBe(href.place(place.id));
    expect(course.textContent).not.toContain(place.name);
    expect(course.textContent).not.toContain(place.directions);
  }
  expect(course.querySelector('a[href^="http"], .walking-map')).toBeNull();
  expect(screen.getByRole("heading", { level: 1, name: "을지로 숨은 명소" })).toBeTruthy();
  expect(screen.getByText("0 / 6곳 열었어요")).toBeTruthy();
  expect(screen.getByText("을지로 게임하러 가기").getAttribute("href")).toBe(paths.gameList);
});

it.each(["namsan", "mangwon", "gangnam", "seongsu", "euljiro"] as const)(
  "%s 권역에 공개 경유지와 지도 핀, 추천 진입점을 제공한다", (id) => {
    const page = openCourse(id);
    expect(screen.getByRole("heading", { level: 1, name: walkingCourses[id].name })).toBeTruthy();
    expect(recommendations(id)[0].id).toBe(id);
    expect(recommendations().some(card => card.id === id)).toBe(true);
    const overlay = screen.getByRole("group", { name: "코스 방문 순서" });
    const map = within(overlay);
    const stops = courseStops(id);
    expect(stops).toHaveLength(walkingCourses[id].ids.length);
    stops.forEach((place, i) => {
      expect(place).toMatchObject({ area: id, game: undefined, visitOnHold: false });
      expect(publicPoints.has(place.id)).toBe(true);
      expect(map.getByRole("link", { name: `${i + 1}. ${place.name}` }).getAttribute("href")).toBe(paths.discover);
    });
    const buttons = map.getAllByRole("link");
    const location = (el: HTMLElement) => [parseFloat(el.style.left), parseFloat(el.style.top)];
    const segments = overlay.querySelectorAll("line");
    expect(overlay.querySelector("circle")).toBeNull();
    expect(segments).toHaveLength(buttons.length - 1);
    segments.forEach((line, i) => {
      const coordinates = ["x1", "y1", "x2", "y2"].map(key => Number(line.getAttribute(key)));
      const centers = [...location(buttons[i]), ...location(buttons[i + 1])];
      coordinates.forEach((value, j) => expect(value).toBeCloseTo(centers[j]));
    });
    for (const [index, button] of buttons.entries()) {
      const [x, y] = location(button);
      for (const other of buttons.slice(index + 1)) {
        const [otherX, otherY] = location(other);
        expect(Math.hypot(x - otherX, y - otherY)).toBeGreaterThanOrEqual(38);
      }
    }
    expect(page.querySelector(".walking-course")).toBeTruthy();
    expect(page.querySelectorAll("ol .walking-number")).toHaveLength(stops.length);
    expect([...page.querySelectorAll("ol strong")].map(el => el.textContent)).toEqual(stops.map(p => p.name));
    expect([...page.querySelectorAll("ol .walking-number")].map(el => el.textContent)).toEqual(
      stops.map((_, index) => String(index + 1)),
    );
    expect(page.querySelectorAll("ol time")).toHaveLength(id === "namsan" ? stops.length : 0);
  },
);

it("망원시장에서 한강공원까지 가고 발견 지도와 출발지 길찾기를 구분한다", () => {
  const course = openCourse("mangwon");
  expect([...course.querySelectorAll("ol a")].map(a => [a.querySelector("strong")?.textContent, a.getAttribute("href")])).toEqual(
    ["market", "mangwon-10", "hotteok", "street", "mangwon-06", "mangwon-20", "river"].map(id => [byId(id)?.name, paths.discover]),
  );
  expect(screen.getByText("발견 지도에서 보기").getAttribute("href")).toBe(paths.discover);
  const directions = screen.getByText("네이버지도 길찾기").getAttribute("href")!;
  expect(decodeURIComponent(directions)).toMatch(/^https:\/\/map.naver.com\/p\/directions\/-\/[^/]+,망원시장,,\/-\/walk$/);
  expect(course.textContent).not.toContain(byId("riverside")!.name);
});
