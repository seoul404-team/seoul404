import { expect, it } from "vitest";
import { headingOf, screenHeading } from "./heading";
import { bearing } from "./mapCamera";
import { project, screenPoint } from "./streetMap";

it("iPhone과 Android가 알려 주는 방향을 같은 방위각으로 바꾼다", () => {
  expect(headingOf({ alpha: 10, absolute: false, webkitCompassHeading: 90 })).toBe(90);
  expect(headingOf({ alpha: 270, absolute: true })).toBe(90);
  expect(headingOf({ alpha: 0, absolute: true }, 90)).toBe(90);
  expect(headingOf({ alpha: 270, absolute: false })).toBeUndefined();
  expect(headingOf({ alpha: null, absolute: true })).toBeUndefined();
});

it("북쪽은 지도에서 북쪽에 있는 장소를 향하고 한 바퀴를 넘겨도 가까운 쪽으로 돈다", () => {
  const view = project({ lat: 37.55, lng: 127 }, 16);
  const { left, top } = screenPoint(view, { lat: 37.5501, lng: 127 });
  const center = screenPoint(view, { lat: 37.55, lng: 127 });
  const shown = Math.atan2(left - center.left, center.top - top) * 180 / Math.PI;
  // 기울어진 시점 때문에 화면의 각도는 조금 더 눕는다.
  expect(Math.abs(shown - screenHeading(0))).toBeLessThan(6);
  expect(screenHeading(2, 358 + bearing)).toBe(362 + bearing);
  expect(screenHeading(358, 2 + bearing)).toBe(-2 + bearing);
});
