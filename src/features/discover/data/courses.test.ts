// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, expect, it } from "vitest";
import { href, paths } from "../../../shared/navigation/paths";
import { byId } from "../../places";
import { Course } from "../pages/Course";
import { courses } from "./courses";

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

it("비 오는 날 추천은 코엑스와 별마당도서관을 안내하고 강남으로 연결한다", () => {
  const course = openCourse("rain");
  expect(screen.getByText("코엑스").closest("a")?.getAttribute("href")).toBe(href.place("coex"));
  expect(screen.getByText("별마당도서관").closest("a")?.getAttribute("href")).toBe(href.place("starfield"));
  expect(screen.getByText("강남 둘러보기").getAttribute("href")).toBe(href.district("gangnam"));
  expect(course.querySelector(".tv-course-map")).toBeNull();
  expect(screen.queryByText("길찾기")).toBeNull();
});

it("숨은 명소 추천은 해금 전 이름, 도착지, 외부 지도 링크를 노출하지 않는다", () => {
  const course = openCourse("hidden");
  for (const id of courses.hidden.ids) {
    const place = byId(id)!;
    expect(place.area).toBe("euljiro");
    expect(place.game).toBeTruthy();
    expect(screen.getByText(place.hint).closest("a")?.getAttribute("href")).toBe(href.place(id));
    expect(course.textContent).not.toContain(place.name);
    expect(course.textContent).not.toContain(place.directions);
  }
  expect(course.querySelector('a[href^="http"], .tv-course-map')).toBeNull();
  expect(screen.getByText("을지로 둘러보기").getAttribute("href")).toBe(href.district("euljiro"));
});

it("망원동 피크닉은 망원시장에서 시작해 망원한강공원에서 끝난다", () => {
  const course = openCourse("mangwon");
  expect([...course.querySelectorAll("ol a")].map((a) => a.getAttribute("href"))).toEqual(
    ["market", "street", "river"].map(href.place),
  );
  expect(screen.getByText("출발지 지도 검색").getAttribute("href")).toBe(byId("market")?.mapUrl);
  expect(course.textContent).not.toContain(byId("riverside")!.name);
});
