import type { Placement, Room } from "../../progress";
import { itemGroup } from "./decor";

export const sprites: Record<string, string> = {
  자물쇠: "lock",
  "돈까스 접시": "cutlet",
  케이블카: "cable",
  "계단 블록": "stairs",
  "호떡 쿠션": "hotteok",
  "한강 라면": "ramen",
  드론: "drone",
  신호등: "signal",
  책장: "books",
  따릉이: "bike",
  "OX 팻말": "ox",
  쇼핑백: "bag",
  달고나: "dalgona",
  포장마차: "stall",
  "소원 동전": "coin",
  교통카드: "card",
  도마: "board",
  벤치: "bench",
  망원경: "telescope",
};

export const directions = [
  "정면",
  "왼쪽 앞",
  "왼쪽",
  "왼쪽 뒤",
  "뒷면",
  "오른쪽 뒤",
  "오른쪽",
  "오른쪽 앞",
];
export const nextDirection = (direction: number) => (direction + 1) % directions.length;

function validDirection(direction?: number) {
  return direction !== undefined && Number.isInteger(direction) && directions[direction] ? direction : 0;
}

// 중심 좌표는 꾸미기 화면의 430 × 392 기준입니다. 상단 도구와 하단 시트를 침범하지 않습니다.
export const stage = { width: 430, height: 392 };
export function constrain({ x, y, direction }: Placement): Placement {
  return {
    x: Math.round(Math.max(43, Math.min(stage.width - 43, x))),
    y: Math.round(Math.max(140, Math.min(stage.height - 43, y))),
    direction: validDirection(direction),
  };
}

// 첫 배치만 포포 옆 빈 곳을 찾습니다. 이미 놓인 물건은 추가·제거해도 움직이지 않습니다.
const slots = [278, 346, 209, 140].flatMap((y) =>
  [318, 112, 387, 43, 249, 181].filter((x) => y <= 209 || Math.abs(x - 215) > 80).map((x) => ({ x, y })),
);

function freeSpot(others: Placement[]) {
  const space = ({ x, y }: { x: number; y: number }) =>
    Math.min(...others.map((p) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y))));
  return (
    slots.find((slot) => space(slot) >= 66) ??
    slots.reduce((best, slot) => (space(slot) > space(best) ? slot : best))
  );
}

export function arrange(items: string[], saved?: Room): Room {
  const props: Room["props"] = {};
  const placed = items.filter((item) => Object.hasOwn(sprites, item));
  for (const item of placed) {
    const p = saved?.props?.[item];
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) props[item] = constrain(p);
  }
  for (const item of placed) {
    if (!props[item]) {
      // 이전 버전에서 뒤집어 둔 물건은 반대쪽을 바라보게 합니다.
      props[item] = {
        ...freeSpot(Object.values(props)),
        direction: items.includes("flip:" + item) ? 4 : 0,
      };
    }
  }
  return { popoDirection: validDirection(saved?.popoDirection), props };
}

export function equip(items: string[], name: string) {
  if (items.includes(name)) return items;
  const group = itemGroup(name);
  const rest = group === 1 || group === 2 ? items : items.filter((item) => itemGroup(item) !== group);
  return [...rest, name];
}

// 170×40 메뉴를 선택한 물건에서 12px 띄웁니다. 상단 버튼과 겹칠 때만 아래에 둡니다.
export function toolbarCenter({ x, y }: Placement) {
  return { x: Math.max(93, Math.min(stage.width - 93, x)), y: y < 192 ? y + 68 : y - 68 };
}

export function countPosition(props: Room["props"], selected: string) {
  const menu = props[selected] && toolbarCenter(props[selected]);
  // 기본 위치부터 차례로 검사하고 양쪽이 모두 차면 취소와 제목 사이로 옮깁니다.
  for (const x of [64, 366]) {
    if (menu && Math.abs(menu.x - x) < 138 && Math.abs(menu.y - 292) < 38) continue;
    if (Object.values(props).every((p) => Math.abs(p.x - x) >= 88 || Math.abs(p.y - 292) >= 56)) {
      return { left: x - 48, top: 279 };
    }
  }
  return { left: 76, top: 64 };
}
