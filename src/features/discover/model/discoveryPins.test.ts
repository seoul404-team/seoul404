// @vitest-environment jsdom
import { expect, it } from "vitest";
import { areas, places } from "../../places";
import { districtView, publicPoints } from "../data/discoveryPoints";
import { hiddenPreviewPoints } from "../data/hiddenPoints";
import { towerView } from "../data/publicPoints";
import { districtTones, outsideTone } from "../data/districtColors";
import { discoveryPins, pinSize, secretPinSize } from "./discoveryPins";
import { move, project, screenPoint } from "./streetMap";
import { buildingVisibility, decodeBuildings } from "./buildings";

const defaults = {
  eligible: new Set(publicPoints.keys()), filter: "전체", saved: () => false,
  bottom: 710, illustrated: false, reserved: [{ left: 370, top: 692, width: 44, height: 44 }],
};

it("남산 초입의 가까운 세 장소는 이름을 따로 붙이고 같은 골목만 묶는다", () => {
  const pins = discoveryPins(towerView, publicPoints, defaults);
  expect(pins.length).toBeGreaterThanOrEqual(13);
  expect(pins.filter(p => p.label).length).toBeGreaterThanOrEqual(13);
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
  const icons = new Set<object>(pins.map(pin => pin.icon));
  for (const pin of pins) {
    const { id } = pin.places[0];
    expect(pin).toMatchObject(screenPoint(view, publicPoints.get(id)!));
    expect(pin.icon).toMatchObject({ left: pin.left - pinSize / 2, top: pin.top - pinSize / 2, width: pinSize, height: pinSize });
    for (const box of pin.label ? [pin.icon, pin.label] : [pin.icon]) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.left + box.width).toBeLessThanOrEqual(430);
      expect(box.top).toBeGreaterThan(154);
      expect(box.top + box.height).toBeLessThan(742);
      for (const b of occupied) {
        // 둥근 핀끼리는 네모 상자가 아니라 중심 거리로 겹침을 본다.
        if (icons.has(box) && icons.has(b)) {
          expect(Math.hypot(box.left - b.left, box.top - b.top), id).toBeGreaterThanOrEqual(box.width);
          continue;
        }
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
    expect(pin.icon).toMatchObject({ width: secretPinSize(view.zoom), height: secretPinSize(view.zoom) });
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

it("같은 건물 윤곽을 사용하고 화면에 보이는 면적에 따라 점진적으로 표시한다", () => {
  const tile = new Int16Array([120, 160, 60, 4 * 256 + 12, 90, 130, 150, 130, 150, 190, 90, 190]);
  const [building] = decodeBuildings("13973-6347", tile.buffer);
  expect(building.height).toBe(12);
  expect(building.corners).toHaveLength(8);
  const values = [14.5, 14.8, 15, 15.2, 15.5, 16.5].map(zoom => buildingVisibility(zoom, 60 * 2 ** (zoom - 14) / 16));
  expect(values[0]).toBe(0);
  expect(values.at(-1)).toBe(1);
  expect(values.every((value, i) => i === 0 || value >= values[i - 1])).toBe(true);
  expect(values[1]).toBeGreaterThan(0);
  expect(values[1]).toBeLessThan(1);
});

it("건물은 타일 중심 좌표가 속한 권역의 색을 따르고 권역 밖에서는 무채색이다", () => {
  function paletteAt(point: { lat: number; lng: number }) {
    const { x, y } = project(point, 14);
    const col = Math.floor(x / 256), row = Math.floor(y / 256);
    const tile = new Int16Array([
      Math.round((x - col * 256) * 16), Math.round((y - row * 256) * 16),
      60, 4 * 256 + 12, 90, 130, 150, 130, 150, 190, 90, 190,
    ]);
    return decodeBuildings(col + "-" + row, tile.buffer)[0].palette;
  }
  const palettes = ["coex", "tower", "market", "forest", "euljiro-01"].map(id => paletteAt(publicPoints.get(id)!));
  expect(palettes).toEqual(["gangnam", "namsan", "mangwon", "seongsu", "euljiro"].map(id => districtTones[id as keyof typeof districtTones]));
  expect(paletteAt({ lat: 37.49, lng: 127.04 })).toEqual(outsideTone);
});

it("게임으로 연 명소는 대표 핀보다 먼저 보인다", () => {
  const point = publicPoints.get("tower")!;
  const points = new Map([["tower", point], ["jamdubong", point]]);
  const options = { ...defaults, eligible: new Set(points.keys()), reserved: [] };
  for (const zoom of [11.7, 12, 12.5, 13, 17]) {
    const view = project(point, zoom);
    const [pin] = discoveryPins(view, points, { ...options, locked: () => false });
    expect(pin.places.map(p => p.id)).toEqual(["jamdubong", "tower"]);
    expect(discoveryPins(view, points, { ...options, locked: () => true })[0].places[0].id).toBe("tower");
  }
});

it("일반 장소는 늘 21px이고 숨은 명소만 확대하면 23px로 커진다", () => {
  const point = publicPoints.get("tower")!;
  const size = (id: string, zoom: number, options = {}) => discoveryPins(project(point, zoom), new Map([[id, point]]),
    { ...defaults, eligible: new Set([id]), reserved: [], ...options })[0].icon.width;
  for (const [zoom, secret] of [[11.7, 21], [12, 21], [12.25, 22], [12.7, 23], [13, 23], [17, 23]]) {
    const normal = size("tower", zoom);
    expect(normal).toBe(21);
    expect(size("jamdubong", zoom, { locked: () => true }) * 36 / 40).toBeCloseTo(secret);
    expect(size("jamdubong", zoom, { locked: () => false }) * 36 / 40).toBeCloseTo(secret);
    expect(size("tower", zoom, { saved: () => true })).toBe(normal);
    expect(size("tower", zoom, { filter: "볼거리" })).toBe(normal);
    expect(size("jamdubong", zoom, { illustrated: true })).toBe(size("tower", zoom, { illustrated: true }));
  }
});
