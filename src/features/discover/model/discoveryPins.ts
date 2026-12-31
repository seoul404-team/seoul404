import { places, type Place } from "../../places";
import { hiddenPinLabel } from "../data/hiddenPoints";
import type { MapPoints } from "../data/mapPoints";
import { screenProjection, viewport, type MapSize, type View } from "./streetMap";

type Box = { left: number; top: number; width: number; height: number };
type Pin = {
  left: number; top: number; icon: Box; label?: Box;
  // 자기 자신과, 그림이 겹쳐 따로 누르기 어려운 장소.
  places: Place[];
  // 옆 핀의 자리를 침범하지 않는 누르는 영역의 지름.
  tap: number;
};
type Options = {
  eligible: Set<string>; selected?: Place; saved: (id: string) => boolean;
  bottom: number; filter: string; reserved: Box[]; locked?: (place: Place) => boolean;
  // 방금 열려 크게 보여 주는 핀이 있다.
  reveal?: boolean;
  size?: MapSize; headerOffset?: number; translate?: (name: string) => string;
};
export const landmarks = new Set(["tower", "market", "coex", "forest", "euljiro-01"]);

function labelLimit(zoom: number) {
  // 서울 전체에서는 동네 색과 그림만 남긴다.
  return zoom < 12.5 ? 0 : zoom < 14 ? 9 : zoom < 17 ? 19 : 28;
}

export const pinSize = 21;
const overviewPinSize = 15;
// 서울 전체(11.7)에서는 동네 색이 보이게 작게 그리고, 일반 핀이 나타나는 12.5까지 원래 크기로 키운다.
const pinGrowth = (zoom: number) => Math.min(1, Math.max(0, (zoom - 12) * 2));
// 골목이 보일 만큼 확대하면(15.5~18) 작아 보이지 않게 조금 더 키운다.
const closePinSize = 26;
const closeGrowth = (zoom: number) => Math.min(1, Math.max(0, (zoom - 15.5) / 2.5));
export function placePinSize(zoom: number) {
  return overviewPinSize + (pinSize - overviewPinSize) * pinGrowth(zoom) + (closePinSize - pinSize) * closeGrowth(zoom);
}
// 숨은 명소는 확대하면 일반 핀보다 2px 크다.
// 40px 원화 중 4px은 흰 테두리라 눈에 보이는 안쪽 36px을 기준으로 맞춘다.
export function secretPinSize(zoom: number) {
  return (placePinSize(zoom) + 2 * pinGrowth(zoom)) * 40 / 36;
}

function overlaps(a: Box, b: Box) {
  return a.left < b.left + b.width + 3 && b.left < a.left + a.width + 3 &&
    a.top < b.top + b.height + 3 && b.top < a.top + a.height + 3;
}

// 회색 일반 핀이 앞선 핀과 벌어져야 하는 거리. 서울 전체에서는 동네 색이 보이게 숨기고,
// 확대할수록 촘촘하게 보여 주다가 가장 가까운 배율에서는 모두 보여 준다.
export function plainPinGap(zoom: number) {
  if (zoom < 12.5) return Infinity;
  return zoom < 15.5 ? 64 - (zoom - 12.5) * 44 / 3 : Math.max(0, 20 - (zoom - 15.5) * 40 / 3);
}

// 저장한 곳, 숨은 명소, 고른 카테고리와 동네의 대표 장소는 겹치더라도 제자리에 그리고 나머지는 자리가 있을 때 나타난다.
// 앞에 놓을 핀부터 돌려주며, 이름은 아래, 위, 양옆 순으로 빈 자리를 찾는다.
export function discoveryPins(view: View, points: MapPoints, options: Options) {
  const { eligible, selected, saved, bottom, filter, reserved, locked, reveal, size: screen = viewport, headerOffset = 0, translate } = options;
  const toScreen = screenProjection(view, screen);
  const gap = plainPinGap(view.zoom);
  const candidates = places.flatMap(place => {
    const { id } = place;
    if (!eligible.has(id)) return [];
    const point = points.get(id);
    if (!point || (place.visitOnHold && !place.game)) return [];
    const { left, top } = toScreen(point);
    // 지도를 옮길 때 가장자리의 핀이 깜빡이지 않도록 화면 바로 밖의 핀까지 함께 비교한다.
    if (left < -screen.width || left > screen.width * 2 || top < -screen.height || top > screen.height * 2) return [];
    const current = id === selected?.id;
    const kept = saved(id) && !locked?.(place);
    const highlighted = filter !== "전체" && place.tags.includes(filter);
    const opened = !!place.game && !locked?.(place);
    // 저장한 곳, 게임으로 연 명소의 원화, 대표 핀, 잠긴 명소, 고른 카테고리 순으로 앞에 놓는다.
    const rank = current ? 10 : kept ? 9 : opened ? 8.5 : landmarks.has(id) ? 8 : place.game ? 6 : highlighted ? 5 : 0;
    return [{ left, top, place, current, rank, always: rank > (gap < Infinity || place.game || highlighted ? 0 : 8.5), base: place.game ? secretPinSize(view.zoom) : placePinSize(view.zoom) }];
  });
  candidates.sort((a, b) => b.rank - a.rank);
  const shown: typeof candidates = [];
  for (const pin of candidates) {
    if (pin.always || (gap < Infinity && !shown.some(front => Math.hypot(front.left - pin.left, front.top - pin.top) < gap))) shown.push(pin);
  }
  const pins = shown.flatMap((pin): Pin[] => {
    const { left, top, place, current, base } = pin;
    if (left < 16 || left > screen.width - 16 || top < 177 + headerOffset || top > bottom) return [];
    // 고른 핀은 뾰족한 끝이 장소를 가리키는 물방울이라 위로 솟는다.
    const size = !current ? base : reveal ? 80 : 48;
    const tall = !current ? base : reveal ? 94 : 56;
    const icon = { left: left - size / 2, top: current ? top + 2 - tall : top - size / 2, width: size, height: tall };
    if (!(current && reveal) && (icon.left < 1 || icon.left + size > screen.width - 1 || icon.top < 158 + headerOffset ||
        reserved.some(box => overlaps(icon, box)))) return [];
    const distance = (other: typeof pin) => Math.hypot(other.left - left, other.top - top);
    // 자리가 없어 숨은 장소도 겹친 핀의 목록에서는 찾을 수 있다.
    const together = candidates.filter(other => other !== pin && distance(other) < (base + other.base) / 2);
    const nearest = Math.min(44, ...shown.filter(other => other !== pin).map(distance));
    return [{ left, top, icon, places: [place, ...together.map(other => other.place)], tap: Math.max(base, nearest) }];
  });

  const occupied = [...reserved, ...pins.map(pin => pin.icon)];
  let labels = labelLimit(view.zoom);
  for (const [i, pin] of pins.entries()) {
    const { left, top, icon, places: [place] } = pin;
    const current = place.id === selected?.id;
    // 앞의 핀에 가려진 핀은 이름이 누구 것인지 알 수 없어 적지 않는다.
    if (!current && (!labels || pins.slice(0, i).some(front => Math.hypot(front.left - left, front.top - top) < pinSize * .75))) continue;
    const original = locked?.(place) ? hiddenPinLabel : place.name;
    const name = translate?.(original) ?? original;
    // 번역한 이름의 로마자는 한글보다 좁고 글자 수는 더 많다.
    const latin = name !== original;
    const length = Array.from(name).reduce((n, letter) =>
      n + (letter === " " ? .4 : /[0-9]/.test(letter) ? .65 : latin && /[a-zé’.-]/.test(letter) ? .63 : latin && /[A-Z&]/.test(letter) ? .8 : 1), 0);
    const width = Math.min(latin ? 168 : 136, Math.ceil(length * 12) + 6);
    const height = 17;
    const clamp = (x: number) => Math.max(6, Math.min(x, screen.width - width - 6));
    const x = clamp(left - width / 2);
    const gap = 3;
    const below = icon.top + icon.height + gap;
    const above = icon.top - height - gap;
    const spots = [
      { left: x, top: below },
      { left: icon.left + icon.width + gap, top: top - height / 2 },
      { left: x, top: above },
      { left: icon.left - width - gap, top: top - height / 2 },
      ...[below, above].flatMap(y => [
        { left: clamp(left - width + 10), top: y },
        { left: clamp(left - 10), top: y },
      ]),
    ].map(p => ({ ...p, width, height }));
    const find = (blocked: Box[]) => spots.find(box =>
      box.left >= 5 && box.left + width <= screen.width - 5 && box.top >= 160 + headerOffset &&
      box.top + height <= bottom + 20 && !blocked.some(other => other !== icon && overlaps(box, other)));
    // 둘레가 막힌 무리는 맨 앞 핀의 이름만 뒤에 깔린 핀 위에 적는다.
    const behind = new Set(pins.filter(other => pin.places.includes(other.places[0])).map(other => other.icon));
    pin.label = find(occupied) ?? (pin.places.length > 1 ? find(occupied.filter(box => !behind.has(box))) : undefined);
    if (pin.label) {
      occupied.push(pin.label);
      labels--;
    }
  }
  return pins;
}
