// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { places } from "../../places";
import { screenPoint, validCoordinates, viewport } from "../model/streetMap";
import { districtView, publicPoints, useDiscoveryPoints } from "./discoveryPoints";
import { hiddenPreviewPoints } from "./hiddenPoints";
import { fetchMapPoints } from "./mapPoints";
import { towerView } from "./publicPoints";

vi.mock("./mapPoints", () => ({ fetchMapPoints: vi.fn() }));
afterEach(cleanup);

it("공개 좌표에는 미확인 장소와 숨은 명소가 없다", () => {
  const pending = new Set(["mangwon-22", "mangwon-23"]);
  const visible = places.filter((p) => !p.game && !p.visitOnHold && !pending.has(p.id));
  expect(new Set(publicPoints.keys())).toEqual(new Set(visible.map((p) => p.id)));
  expect(publicPoints.size).toBe(115);
  expect(publicPoints.get("tower")).toEqual({ lat: 37.5513, lng: 126.98826 });
  for (const point of publicPoints.values()) expect(validCoordinates(point)).toBe(true);
});

it("숨은 명소 32곳은 각자 유효한 좌표와 잠금·개방 원화를 갖는다", () => {
  const hidden = places.filter(p => p.game);
  expect(hidden).toHaveLength(32);
  expect(new Set(hiddenPreviewPoints.keys())).toEqual(new Set(hidden.map(p => p.id)));
  expect(new Set([...hiddenPreviewPoints.values()].map(({ lat, lng }) => JSON.stringify([lat, lng]))).size).toBe(hidden.length);
  for (const place of hidden) {
    expect(validCoordinates(hiddenPreviewPoints.get(place.id)!)).toBe(true);
    expect(place.lockedThumb).toBeTruthy();
    expect(place.thumb).not.toBe(place.lockedThumb);
  }
});

it("최초 화면은 타워 중심이고 남산 선택 시 백범광장과 한옥마을도 같은 배율에 들어온다", () => {
  const tower = publicPoints.get("tower")!;
  const view = districtView("namsan", publicPoints);
  expect(towerView.zoom).toBe(15);
  expect(view.zoom).toBe(towerView.zoom);
  expect(screenPoint(towerView, tower)).toEqual({ left: viewport.width / 2, top: viewport.height / 2 });
  const center = screenPoint(view, tower);
  expect(Math.abs(center.left - viewport.width / 2)).toBeLessThan(40);
  expect(center.top).toBe(viewport.height / 2);
  for (const id of ["park", "hanok", "cable"]) {
    const { left, top } = screenPoint(view, publicPoints.get(id)!);
    expect(left).toBeGreaterThanOrEqual(40);
    expect(left).toBeLessThanOrEqual(390);
    expect(top).toBeGreaterThanOrEqual(185);
    expect(top).toBeLessThanOrEqual(700);
  }
});

it.each([
  ["namsan", "tower"],
  ["mangwon", "market"],
  ["gangnam", "coex"],
  ["seongsu", "forest"],
  ["euljiro", "euljiro-01"],
])("%s 대표 장소와 주변 핀이 검색창과 하단 조작부 사이에 보인다", (area, landmark) => {
  const view = districtView(area, publicPoints);
  const nearby = places.filter((p) => p.area === area && publicPoints.has(p.id));
  const visible = nearby.filter((p) => {
    const { left, top } = screenPoint(view, publicPoints.get(p.id)!);
    return left >= 40 && left <= 390 && top >= 185 && top <= 700;
  });
  expect(visible.map((p) => p.id)).toContain(landmark);
  expect(visible.length).toBeGreaterThanOrEqual(nearby.length * 0.8);
  expect(view.zoom).toBeGreaterThanOrEqual(13);
});

it("조회 실패 전후에 공개 핀을 유지하고 이탈하면 요청을 취소한다", async () => {
  vi.mocked(fetchMapPoints).mockRejectedValueOnce(new Error("offline"));
  const { result, unmount } = renderHook(useDiscoveryPoints);
  const guestPoints = new Map([...publicPoints, ...hiddenPreviewPoints]);
  expect(result.current).toEqual(guestPoints);
  await act(async () => {});
  expect(result.current).toEqual(guestPoints);
  unmount();
  expect(vi.mocked(fetchMapPoints).mock.lastCall![0].aborted).toBe(true);
});

it("검증한 응답만 반영하고 명소별 권한은 다른 방문에 넘기지 않는다", async () => {
  const updated = { lat: 37.551301, lng: 126.98826 };
  const authorized = { lat: 37.5, lng: 127 };
  vi.mocked(fetchMapPoints).mockResolvedValueOnce(new Map([
    ["tower", updated], ["jamdubong", authorized], ["euljiro-35", authorized], ["unknown", authorized],
  ]));
  const { result, unmount } = renderHook(useDiscoveryPoints);
  expect(result.current.get("jamdubong")).toEqual(hiddenPreviewPoints.get("jamdubong"));
  await waitFor(() => expect(result.current.get("jamdubong")).toEqual(authorized));
  expect(result.current.get("tower")).toEqual(updated);
  expect(result.current.has("market")).toBe(true);
  expect(result.current.has("unknown")).toBe(false);
  expect(result.current.get("euljiro-35")).toEqual(hiddenPreviewPoints.get("euljiro-35"));
  expect([...result.current.keys()]).toEqual(places.filter((p) => result.current.has(p.id)).map((p) => p.id));
  unmount();
  vi.mocked(fetchMapPoints).mockResolvedValueOnce(publicPoints);
  const next = renderHook(useDiscoveryPoints);
  expect(next.result.current.get("jamdubong")).toEqual(hiddenPreviewPoints.get("jamdubong"));
});
