import { places, type Place } from "../../places";
import { hiddenPinLabel } from "../data/hiddenPoints";
import type { MapPoints } from "../data/mapPoints";
import { screenProjection, seoul, viewport, type MapSize, type View } from "./streetMap";

type Box = { left: number; top: number; width: number; height: number };
type Pin = {
  left: number; top: number; places: Place[]; icon: Box; label?: Box;
};
type Options = {
  eligible: Set<string>; selected?: Place; saved: (id: string) => boolean;
  bottom: number; illustrated: boolean; filter: string; reserved: Box[]; locked?: (place: Place) => boolean;
  size?: MapSize; headerOffset?: number; translate?: (name: string) => string;
};
export const landmarks = new Set(["tower", "market", "coex", "forest", "euljiro-01"]);

export function mapPinDensity(zoom: number) {
  if (zoom <= 12) return { spacing: 52, labels: 6 };
  if (zoom < 14) return { spacing: 38, labels: 9 };
  if (zoom < 15) return { spacing: 34, labels: 13 };
  if (zoom < 17) return { spacing: 24, labels: 19 };
  return { spacing: 27, labels: 28 };
}

// 숨은 명소만 눈에 띄지 않도록 넓게 볼 때는 일반 장소와 같은 크기로 그린다.
export const pinSize = 21;
// 서울 전체(11.7)에서는 같은 크기이고, 한 단계 확대한 화면(12.7)부터 숨은 명소만 23px다.
// 40px 원화 중 4px은 흰 테두리라 눈에 보이는 안쪽 36px을 기준으로 맞춘다.
export function secretPinSize(zoom: number) {
  return (pinSize + 2 * Math.min(1, Math.max(0, (zoom - 12) * 2))) * 40 / 36;
}

function overlaps(a: Box, b: Box) {
  return a.left < b.left + b.width + 3 && b.left < a.left + a.width + 3 &&
    a.top < b.top + b.height + 3 && b.top < a.top + a.height + 3;
}

// 글자 수 때문에 다른 좌표의 핀을 묶지 않는다. 아이콘 위치를 먼저 확정하고
// 이름은 아래, 위, 양옆 순으로 빈 자리를 찾는다.
export function discoveryPins(view: View, points: MapPoints, options: Options) {
  const { eligible, selected, saved, bottom, illustrated, filter, reserved, locked, size: screen = viewport, headerOffset = 0, translate } = options;
  const pins: Pin[] = [];
  const density = mapPinDensity(view.zoom);
  const toScreen = screenProjection(view, screen);
  const candidates = places.flatMap(place => {
    const { id } = place;
    if (!eligible.has(id)) return [];
    const point = points.get(id);
    if (!point || (place.visitOnHold && !place.game)) return [];
    const { left, top } = toScreen(point);
    if (left < 16 || left > screen.width - 16 || top < 177 + headerOffset || top > bottom) return [];
    const current = id === selected?.id;
    const focus = current && !place.game && !illustrated;
    const highlighted = filter !== "전체" && place.tags.includes(filter);
    const size = current && (focus || illustrated) ? 48 : current && place.game ? 40 :
      illustrated ? (view.zoom <= 15 ? 28 : 36) : place.game ? secretPinSize(view.zoom) : pinSize;
    const icon = { left: left - size / 2, top: focus ? top - 68 : top - size / 2,
      width: size, height: focus ? 68 : size };
    if (icon.left < 1 || icon.left + size > screen.width - 1 || icon.top < 158 + headerOffset ||
        reserved.some(box => overlaps(icon, box))) return [];
    // 게임으로 연 명소의 원화를 대표 핀보다 먼저 보여 주고 잠긴 명소는 확대나 목록에서 찾는다.
    const opened = !!place.game && !locked?.(place);
    const rank = current ? 9 : opened ? 8.5 : landmarks.has(id) ? 8 : place.game ? 6 :
      highlighted ? 5 : saved(id) ? 3 : 0;
    return [{ left, top, icon, place, rank, opened }];
  });
  for (const { place, left, top, icon, opened } of candidates.sort((a, b) => b.rank - a.rank)) {
    const group = pins.find(pin => {
      const dx = Math.abs(pin.left - left), dy = Math.abs(pin.top - top);
      // 둥근 핀과 모서리가 둥근 그림은 대각선 방향이 비어 있다.
      // 실제 외곽 사이가 2px 이상이면 각각 누를 수 있게 남겨 둔다.
      if (density.spacing < 34 && icon.width === pin.icon.width) {
        const round = !illustrated && !place.game && !pin.places[0].game;
        const corner = icon.width / (round ? 2 : 3);
        const flat = icon.width - 2 * corner;
        return Math.hypot(Math.max(0, dx - flat), Math.max(0, dy - flat)) < 2 * corner + 2;
      }
      // 전체 지도에서도 서로 다른 권역의 대표 핀은 실제 아이콘이 겹칠 때만 묶는다.
      if (landmarks.has(place.id) && landmarks.has(pin.places[0].id)) return overlaps(pin.icon, icon);
      // 작게 그려도 44px 터치 영역이 크게 겹치지 않는 간격까지만 따로 남긴다.
      if (opened) return dx < 42 && dy < 42;
      return overlaps(pin.icon, icon) || (dx < density.spacing && dy < density.spacing);
    });
    if (group) group.places.push(place);
    else pins.push({ left, top, icon, places: [place] });
  }

  const occupied = [...reserved, ...pins.map(pin => pin.icon)];
  if (view.zoom <= seoul.zoom) {
    // 묶음 숫자는 44px 버튼의 오른쪽 아래에 있어 작은 아이콘보다 더 넓은 공간을 차지한다.
    for (const pin of pins) {
      if (pin.places.length < 2) continue;
      const width = pin.places.length >= 10 ? 22 : 18;
      occupied.push({ left: pin.left + 22 - width, top: pin.top + 3, width, height: 18 });
    }
  }
  let labels = density.labels;
  for (const pin of pins) {
    const { left, top, icon, places: [place] } = pin;
    const current = place.id === selected?.id;
    if (!current && (!labels || (illustrated && selected))) continue;
    const caption = illustrated && current;
    const original = locked?.(place) ? hiddenPinLabel : place.name;
    const name = translate?.(original) ?? original;
    // 번역한 이름의 로마자는 한글보다 좁고 글자 수는 더 많다.
    const latin = name !== original;
    const length = Array.from(name).reduce((n, letter) =>
      n + (letter === " " ? .4 : /[0-9]/.test(letter) ? .65 : latin && /[a-zé’.-]/.test(letter) ? .63 : latin && /[A-Z&]/.test(letter) ? .8 : 1), 0);
    const width = Math.min(caption ? 192 : latin ? 168 : 136, Math.ceil(length * (caption ? 14 : 12)) + (caption ? 30 : 6));
    const height = caption ? 32 : 17;
    const clamp = (x: number) => Math.max(6, Math.min(x, screen.width - width - 6));
    const x = clamp(left - width / 2);
    const gap = caption ? 6 : 3;
    const below = icon.top + icon.height + gap;
    const above = icon.top - height - gap;
    pin.label = [
      { left: x, top: below },
      { left: icon.left + icon.width + gap, top: top - height / 2 },
      { left: x, top: above },
      { left: icon.left - width - gap, top: top - height / 2 },
      ...[below, above].flatMap(y => [
        { left: clamp(left - width + 10), top: y },
        { left: clamp(left - 10), top: y },
      ]),
    ].map(p => ({ ...p, width, height })).find(box =>
      box.left >= 5 && box.left + width <= screen.width - 5 && box.top >= 160 + headerOffset &&
      box.top + height <= bottom + 20 && !occupied.some(other => other !== icon && overlaps(box, other)));
    if (pin.label) {
      occupied.push(pin.label);
      labels--;
    }
  }
  return pins;
}
