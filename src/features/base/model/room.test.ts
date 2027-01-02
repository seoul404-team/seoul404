import { expect, it } from "vitest";
import { decor, isPlaceCard } from "./decor";
import { arrange, constrain, dimensions, equip, nextDirection, sprites, toolbarCenter } from "./room";

it("진열장 없는 벽에 장소 액자 14개를 걸어도 창틀과 다른 액자를 가리지 않는다", () => {
  const names = decor[1].filter(isPlaceCard);
  const { props } = arrange(["진열장 없음", ...names]);
  const [size] = dimensions(names[0]);
  names.forEach((name, i) => {
    const { x, y } = props[name];
    expect(Math.abs(x - 215) >= 93 + size / 2).toBe(true);
    for (const other of names.slice(0, i)) {
      const p = props[other];
      expect(Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) >= size).toBe(true);
    }
  });
});

it("저장 좌표가 섞인 방에서도 가구와 러그, 벽 소품을 같은 순서와 좌표로 배치한다", () => {
  const items = ["민트 소파", "빈백", "망원경", "원목 책상", "머그컵", "원형 러그",
    "서울 지도", "달력", "포스터", "벽시계", "서울 네온", "flip:빈백", "자물쇠"];
  const room = arrange(items, {
    popoDirection: 7,
    props: {
      "원목 책상": { x: 317, y: 394, direction: 0 },
      머그컵: { x: 317, y: 342, direction: 3 },
      포포: { x: 120, y: 380, direction: 0 },
    },
  });
  expect(room.props).toMatchObject({
    "민트 소파": { x: 248, y: 477, direction: 0 },
    빈백: { x: 44, y: 513, direction: 4 },
    머그컵: { x: 317, y: 353, direction: 3 },
    "원형 러그": { x: 215, y: 441, direction: 0 },
    "서울 네온": { x: 179, y: 120, direction: 0 },
    자물쇠: { x: 389, y: 447, direction: 0 },
  });
});

it("가구와 서울템을 모두 놓아도 초기 위치가 겹치지 않고, 하나를 빼도 나머지는 그대로다", () => {
  const items = [...decor[1], ...decor[2]];
  expect(Object.keys(sprites).sort()).toEqual([...items].sort());
  const room = arrange(items);
  const positions = Object.values(room.props).map((p) => p.x + "/" + p.y);
  expect(new Set(positions).size).toBe(items.length);
  const next = arrange(items.slice(1), room);
  expect(next.props[items[0]]).toBeUndefined();
  for (const item of items.slice(1)) expect(next.props[item]).toEqual(room.props[item]);
});

it("기존 뒤집기 정보와 유효한 좌표만 복원하고 보유하지 않은 소품은 제외한다", () => {
  const room = arrange(["망원경", "빈백", "flip:빈백"], {
    popoDirection: 27,
    props: {
      망원경: { x: -100, y: 999, direction: -1 },
      자물쇠: { x: 170, y: 200, direction: 3 },
    },
  });
  expect(room.popoDirection).toBe(0);
  expect(room.props.빈백.direction).toBe(4);
  expect(room.props.망원경).toEqual({ x: 41, y: 774, direction: 0 });
  expect(room.props.자물쇠).toBeUndefined();
  expect(equip(["갓", "빈백"], "한복")).toEqual(["갓", "빈백", "한복"]);
  expect(nextDirection(7)).toBe(0);
});

it("가장자리에서도 메뉴는 상단 버튼·서랍을 가리지 않는다", () => {
  for (const x of [0, 70, 150, 215, 315, 430]) {
    for (const y of [0, 190, 192, 292, 347, 392]) {
      const beanbag = constrain({ x, y, direction: 0 });
      const center = toolbarCenter(beanbag);
      expect(center.x - 85).toBeGreaterThanOrEqual(0);
      expect(center.x + 85).toBeLessThanOrEqual(430);
      expect(center.y - 20).toBeGreaterThan(94);
      expect(center.y + 20).toBeLessThan(480);
    }
  }
});
