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
  bottom: 710, reserved: [{ left: 370, top: 692, width: 44, height: 44 }],
};

it("남산 초입의 가까운 세 장소는 이름을 따로 붙이고 같은 골목만 겹친다", () => {
  const pins = discoveryPins(towerView, publicPoints, defaults);
  expect(pins.length).toBeGreaterThanOrEqual(13);
  expect(pins.filter(p => p.label).length).toBeGreaterThanOrEqual(12);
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
  expect(pins.filter(p => p.label).length).toBeGreaterThanOrEqual(6);
  const occupied = [...defaults.reserved];
  const owner = new Map<object, typeof pins[number]>(pins.flatMap(pin => [[pin.icon, pin] as const, ...(pin.label ? [[pin.label, pin] as const] : [])]));
  const piled = (a: object, b: object) => owner.get(a)?.places.includes(owner.get(b)?.places[0] ?? places[0]);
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
        // 겹친 핀끼리는 그림이 겹치고, 맨 앞 핀의 이름이 뒤에 깔린 핀 위에 놓일 수 있다.
        if (piled(box, b) || (pins.some(p => p.icon === box) && pins.some(p => p.icon === b))) continue;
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

it("일반 핀은 서울 전체에서 숨고 확대할수록 늘어나며, 저장한 곳은 축소해도 제자리에서 겹친다", () => {
  const anchor = publicPoints.get("tower")!;
  const ids = ["tower", "library", "cable", "park", "hanok", "tonkatsu", "mokmyeok", "burger"];
  const points = new Map(ids.map((id, index) => [id, {
    lng: anchor.lng + (index % 4 - 1.5) * .0008, lat: anchor.lat + (index < 4 ? .0005 : -.0005),
  }]));
  const pinLayout = (zoom: number, saved = () => false) => discoveryPins(project(anchor, zoom), points, { ...defaults, eligible: new Set(ids), reserved: [], saved });
  expect(pinLayout(12)).toEqual([]);
  const counts = [12.5, 14.5, 15.5, 17].map(zoom => pinLayout(zoom).length);
  expect(counts).toEqual([...counts].sort((a, b) => a - b));
  expect(counts[0]).toBeLessThan(ids.length);
  // 숨은 이웃도 보이는 핀의 목록에서 찾을 수 있다.
  expect(new Set(pinLayout(12.5).flatMap(pin => pin.places.map(p => p.id)))).toEqual(new Set(ids));
  const overview = pinLayout(12, () => true);
  expect(overview.every(pin => !pin.label)).toBe(true);
  const detail = pinLayout(17);
  expect(overview).toHaveLength(ids.length);
  expect(detail).toHaveLength(ids.length);
  // 겹친 핀은 누른 장소를 앞세운 목록을 열고, 떨어진 핀은 그 장소만 연다.
  for (const pin of overview) expect(new Set(pin.places.map(p => p.id))).toEqual(new Set(ids));
  expect(new Set(overview.map(pin => pin.places[0].id))).toEqual(new Set(ids));
  for (const pin of detail) {
    expect(pin.places).toHaveLength(1);
    expect(pin.tap).toBe(44);
  }
  expect(overview.filter(pin => pin.label).length).toBeLessThan(detail.filter(pin => pin.label).length);
});

it("을지로에서 잠긴 핀과 열린 핀이 겹치면 열린 핀의 원화를 앞에 놓는다", () => {
  const view = districtView("euljiro", hiddenPreviewPoints, true);
  const eligible = new Set(["euljiro-30", "euljiro-32"]);
  const pins = discoveryPins(view, hiddenPreviewPoints, {
    ...defaults, eligible, filter: "숨은 명소", locked: place => place.id === "euljiro-30",
  });
  expect(pins).toHaveLength(2);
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
    // 서울 전체에서는 대표 핀도 숨기고 숨은 명소만 남긴다.
    expect(discoveryPins(view, points, { ...options, locked: () => true })[0].places[0].id).toBe(zoom < 12.5 ? "jamdubong" : "tower");
  }
});

it("저장한 곳은 겹쳐도 맨 앞에 보인다", () => {
  const point = publicPoints.get("tower")!;
  const points = new Map(["tower", "jamdubong", "park"].map(id => [id, point]));
  const options = { ...defaults, eligible: new Set(points.keys()), reserved: [], locked: () => false };
  expect(discoveryPins(project(point, 13), points, options)[0].places[0].id).toBe("jamdubong");
  expect(discoveryPins(project(point, 13), points, { ...options, saved: id => id === "park" })[0].places[0].id).toBe("park");
});

it("서울 전체에서는 핀이 15px이고 확대하면 일반 장소는 21px, 골목까지 확대하면 26px로 커지며 숨은 명소는 2px 더 크다", () => {
  const point = publicPoints.get("tower")!;
  const size = (id: string, zoom: number, options = {}) => discoveryPins(project(point, zoom), new Map([[id, point]]),
    { ...defaults, eligible: new Set([id]), reserved: [], ...options })[0].icon.width;
  for (const [zoom, plain, secret] of [[11.7, 15, 15], [12, 15, 15], [12.25, 18, 19], [12.5, 21, 23], [13, 21, 23], [15.5, 21, 23], [16.75, 23.5, 25.5], [18, 26, 28], [19, 26, 28]]) {
    const normal = size("tower", zoom, { saved: () => true });
    expect(normal).toBe(plain);
    expect(size("jamdubong", zoom, { locked: () => true }) * 36 / 40).toBeCloseTo(secret);
    expect(size("jamdubong", zoom, { locked: () => false }) * 36 / 40).toBeCloseTo(secret);
    if (zoom >= 12.5) expect(size("tower", zoom)).toBe(normal);
    expect(size("tower", zoom, { filter: "볼거리" })).toBe(normal);
  }
});
