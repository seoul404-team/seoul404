import { expect, it } from "vitest";
import { decor } from "./decor";
import { arrange, constrain, equip, nextDirection, sprites, toolbarCenter } from "./room";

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
