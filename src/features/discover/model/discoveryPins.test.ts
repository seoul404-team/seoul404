// @vitest-environment jsdom
import { expect, it } from "vitest";
import { areas, places } from "../../places";
import { districtView, publicPoints } from "../data/discoveryPoints";
import { hiddenPreviewPoints } from "../data/hiddenPoints";
import { towerView } from "../data/publicPoints";
import { discoveryPins } from "./discoveryPins";
import { move, project, screenPoint } from "./streetMap";
import { styleMapTile } from "./mapDesign";

const defaults = {
  eligible: new Set(publicPoints.keys()), filter: "전체", saved: () => false,
  bottom: 710, illustrated: false, reserved: [{ left: 370, top: 692, width: 44, height: 44 }],
};

it("남산 초입의 가까운 세 장소는 이름을 따로 붙이고 같은 골목만 묶는다", () => {
  const pins = discoveryPins(towerView, publicPoints, defaults);
  expect(pins.length).toBeGreaterThanOrEqual(13);
  expect(pins.every(p => p.label)).toBe(true);
  for (const id of ["tower", "cable", "tonkatsu", "mokmyeok", "library", "hanok", "park"]) {
    const pin = pins.find(p => p.places[0].id === id);
    expect(pin?.label, id).toBeDefined();
    expect(pin?.places).toHaveLength(1);
  }
  const market = pins.find(p => p.places[0].id === "market-shinheung")!;
  expect(market.places.map(p => p.id)).toContain("oit");
  expect(market.places.map(p => p.id)).not.toContain("stair");
});

it("N서울타워가 오른쪽 위로 이동한 해방촌 화면에서도 가까운 장소를 구분한다", () => {
  const view = move(towerView, -64, 141);
  const pins = discoveryPins(view, publicPoints, defaults);
  const named = pins.filter(pin => pin.label).map(pin => pin.places[0].id);
  expect(named).toEqual(expect.arrayContaining([
    "tower", "library", "market-shinheung", "burger", "sikdang", "comfortable", "stair", "noodles",
  ]));
});

it.each(areas)("%s 동네의 표시 위치는 원 좌표와 일치하고 이름과 아이콘이 서로 가리지 않는다", area => {
  const view = districtView(area, publicPoints);
  const eligible = new Set(places.filter(p => p.area === area).map(p => p.id));
  const pins = discoveryPins(view, publicPoints, { ...defaults, eligible });
  expect(pins.filter(p => p.label).length).toBeGreaterThanOrEqual(7);
  const occupied = [...defaults.reserved];
  for (const pin of pins) {
    const { id } = pin.places[0];
    expect(pin).toMatchObject(screenPoint(view, publicPoints.get(id)!));
    expect(pin.icon).toMatchObject({ left: pin.left - 9, top: pin.top - 9, width: 18, height: 18 });
    for (const box of pin.label ? [pin.icon, pin.label] : [pin.icon]) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.left + box.width).toBeLessThanOrEqual(430);
      expect(box.top).toBeGreaterThan(154);
      expect(box.top + box.height).toBeLessThan(742);
      for (const b of occupied) {
        expect(box.left >= b.left + b.width || b.left >= box.left + box.width ||
          box.top >= b.top + b.height || b.top >= box.top + box.height, id).toBe(true);
      }
      occupied.push(box);
    }
  }
});

it.each(areas)("%s 숨은 명소 필터는 모든 사각 핀을 실제 위치에 배치한다", area => {
  const view = districtView(area, hiddenPreviewPoints, true);
  const hidden = places.filter(p => p.area === area && p.game);
  const eligible = new Set(hidden.map(p => p.id));
  const options = { ...defaults, eligible, filter: "숨은 명소", locked: () => true };
  const pins = discoveryPins(view, hiddenPreviewPoints, options);
  expect(new Set(pins.flatMap(pin => pin.places.map(p => p.id)))).toEqual(eligible);
  for (const pin of pins) {
    expect(pin).toMatchObject(screenPoint(view, hiddenPreviewPoints.get(pin.places[0].id)!));
    expect(pin.icon).toMatchObject({ width: 40, height: 40 });
  }
  for (const place of hidden) {
    const point = hiddenPreviewPoints.get(place.id)!;
    const close = project(point, 17);
    const locked = discoveryPins(close, hiddenPreviewPoints, { ...options, eligible: new Set([place.id]) });
    const open = discoveryPins(close, hiddenPreviewPoints, { ...options, eligible: new Set([place.id]), locked: () => false });
    expect(locked[0]).toMatchObject({ ...screenPoint(close, point), places: [place] });
    expect(open[0]?.icon).toEqual(locked[0]?.icon);
  }
});

it("같은 화면 위치에 핀이 모이면 축소 지도에서 대표 아이콘과 이름을 더 적게 표시한다", () => {
  const anchor = publicPoints.get("tower")!;
  const ids = ["tower", "library", "cable", "park", "hanok", "tonkatsu", "mokmyeok", "burger"];
  function pinLayout(zoom: number) {
    const view = project(anchor, zoom);
    const points = new Map(ids.map((id, index) => [id, {
      lng: anchor.lng + (index % 4 - 1.5) * 35 * 360 / (256 * 2 ** zoom),
      lat: anchor.lat + (index < 4 ? 16 : -16) * 360 * Math.cos(anchor.lat * Math.PI / 180) / (256 * 2 ** zoom),
    }]));
    return discoveryPins(view, points, { ...defaults, eligible: new Set(ids), reserved: [] });
  }
  const overview = pinLayout(12);
  const detail = pinLayout(17);
  expect(overview.length).toBeLessThan(detail.length);
  expect(overview.filter(pin => pin.label).length).toBeLessThan(detail.filter(pin => pin.label).length);
  expect(new Set(overview.flatMap(pin => pin.places.map(place => place.id)))).toEqual(new Set(ids));
});

it("을지로에서 잠긴 핀과 열린 핀이 겹치면 열린 핀의 원화를 보여 준다", () => {
  const view = districtView("euljiro", hiddenPreviewPoints, true);
  const eligible = new Set(["euljiro-30", "euljiro-32"]);
  const pins = discoveryPins(view, hiddenPreviewPoints, {
    ...defaults, eligible, filter: "숨은 명소", locked: place => place.id === "euljiro-30",
  });
  expect(pins).toHaveLength(1);
  expect(pins[0].places.map(p => p.id)).toEqual(["euljiro-32", "euljiro-30"]);
  expect(pins[0]).toMatchObject(screenPoint(view, hiddenPreviewPoints.get("euljiro-32")!));
});

it("배경 글자는 주변 면에 섞고 길과 건물, 녹지, 물의 밝기 차이를 유지한다", () => {
  const pixels = new Uint8ClampedArray(9 * 9 * 4);
  for (let i = 0; i < 81; i++) pixels.set([173,209,158,255], i * 4);
  pixels.set([55,55,55,255], 40 * 4);
  pixels.set([255,255,255,255, 217,208,201,255, 170,211,223,255], 0);
  styleMapTile(pixels, 9);
  const [road, building, water, park] = [0, 4, 8, 12].map(i => pixels[i]);
  expect(pixels[40 * 4]).toBe(park);
  expect(road).toBeGreaterThan(park);
  expect(park).toBeGreaterThan(building);
  expect(water).toBeLessThan(park);
  expect(Math.min(...pixels)).toBeGreaterThanOrEqual(210);
});
