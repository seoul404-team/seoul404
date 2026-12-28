// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import sharp from "sharp";
import { afterEach, expect, it } from "vitest";
import { hiddenPreviewPoints } from "../data/hiddenPoints";
import { publicPoints } from "../data/publicPoints";
import { move, project, screenPoint, type View } from "../model/streetMap";
import { DistrictOverlay } from "./DistrictOverlay";

afterEach(cleanup);

const size = { width: 390, height: 620 };
const districts = [
  ["gangnam", "coex", "#272729"],
  ["namsan", "tower", "#D4FC4F"],
  ["mangwon", "market", "#893FFF"],
  ["seongsu", "forest", "#FF6F00"],
  ["euljiro", "euljiro-01", "#FF3BA7"],
] as const;

async function colorAtPlace(svg: SVGSVGElement, view: View, id: string, hex: string) {
  const { left, top } = screenPoint(view, publicPoints.get(id)!, size);
  const pixel = await sharp(Uint8Array.from(new TextEncoder().encode(svg.outerHTML)))
    .extract({ left: Math.round(left), top: Math.round(top), width: 1, height: 1 })
    .ensureAlpha().raw().toBuffer();
  expect(pixel[3]).toBeGreaterThan(8);
  for (let channel = 0; channel < 3; channel++) {
    const value = parseInt(hex.slice(1 + 2 * channel, 3 + 2 * channel), 16);
    // 반투명 도형을 래스터화할 때 알파 곱셈과 역변환 사이의 반올림 오차를 허용한다.
    expect(Math.abs(pixel[channel] - value)).toBeLessThanOrEqual(Math.ceil(255 / pixel[3]));
  }
  return pixel[3];
}

it.each(districts)("%s · 서울 전체 보기와 확대한 지도에서 %s 핀 좌표에 권역색이 맞는다", async (area, placeId, color) => {
  const overview = project({ lat: 37.54, lng: 126.98 }, 11);
  const { container, rerender } = render(<DistrictOverlay view={overview} size={size} />);
  const svg = container.querySelector("svg")!;
  expect(svg.getAttribute("aria-hidden")).toBe("true");
  expect(svg.querySelector(`path[data-district="${area}"]`)?.getAttribute("fill")).toBe(color);
  const overviewAlpha = await colorAtPlace(svg, overview, placeId, color);

  expect(overviewAlpha).toBeLessThanOrEqual(51);
  const detail = move(project(publicPoints.get(placeId)!, 14.5), 73, -49, size);
  rerender(<DistrictOverlay view={detail} size={size} />);
  expect(await colorAtPlace(svg, detail, placeId, color)).toBeLessThan(overviewAlpha);
});

it("양재천·선유도·혜화와 강남의 연결 구간까지 기존 권역색이 닿는다", async () => {
  const extent = { width: 1600, height: 1200 };
  const view = project({ lat: 37.53, lng: 126.98 }, 13);
  const { container } = render(<DistrictOverlay view={view} size={extent} />);
  const svg = container.querySelector("svg")!;
  const pixels = await sharp(Uint8Array.from(new TextEncoder().encode(svg.outerHTML)))
    .extractChannel("alpha").raw().toBuffer();
  function alpha(point: { lat: number; lng: number }) {
    const { left, top } = screenPoint(view, point, extent);
    return pixels[Math.floor(top) * extent.width + Math.floor(left)];
  }
  for (const point of [
    hiddenPreviewPoints.get("gangnam-24")!, // 양재천
    publicPoints.get("mangwon-08")!, // 선유도
    { lat: 37.5451, lng: 126.8962 }, // 선유도 북서쪽 끝
    { lat: 37.5419, lng: 126.9032 }, // 선유도 남동쪽 끝
    hiddenPreviewPoints.get("euljiro-33")!, // 혜화
    { lat: 37.51, lng: 127.034 },
    { lat: 37.524, lng: 127.054 },
  ]) expect(alpha(point)).toBeGreaterThan(0);
  expect(alpha({ lat: 37.49, lng: 127.04 })).toBe(0);
  expect(alpha({ lat: 37.54179, lng: 126.90431 })).toBe(0); // 선유도 동쪽 한강
});

it("거리 단위로 확대하면 권역색이 사라지고 축소하면 다시 보인다", () => {
  const coex = publicPoints.get("coex")!;
  const { container, rerender } = render(<DistrictOverlay view={project(coex, 16)} size={size} />);
  expect(container.querySelector("svg")).toBeNull();
  rerender(<DistrictOverlay view={project(coex, 13)} size={size} />);
  expect(container.querySelector('[data-district="gangnam"]')).toBeTruthy();
});

it.each(districts)("발견 지도에서 %s 권역의 색 농도는 최대 확대까지 유지된다", async (area, placeId, color) => {
  const center = publicPoints.get(placeId)!;
  const { container, rerender } = render(<DistrictOverlay view={project(center, 12)} size={size} fixed />);
  const svg = container.querySelector("svg")!;
  expect(svg.querySelector(`[data-district="${area}"]`)?.getAttribute("fill")).toBe(color);
  const initial = await colorAtPlace(svg, project(center, 12), placeId, color);
  for (const zoom of [14.5, 16, 19]) {
    const view = project(center, zoom);
    rerender(<DistrictOverlay view={view} size={size} fixed />);
    expect(await colorAtPlace(svg, view, placeId, color)).toBe(initial);
  }
});
