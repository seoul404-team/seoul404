import { expect, it } from "vitest";
import { availableDecor, decor, itemGroup, numberOf, slot } from "./decor";

it("이름으로 찾은 분류와 번호가 기존 목록의 첫 위치와 일치한다", () => {
  for (const name of [...decor.flat(), "포포", "flip:빈백", ""]) {
    const group = decor.findIndex(items => items.includes(name));
    expect(itemGroup(name)).toBe(group);
    expect(numberOf(name)).toBe(decor[group]?.indexOf(name) ?? -1);
  }
  expect(slot("한복")).toBe(10);
});

it("획득 기록이 없는 보상과 그 회전 정보는 이전 배치에 남아 있어도 표시하지 않는다", () => {
  const items = ["자물쇠", "flip:자물쇠", "한복", "빈백", "flip:빈백", "빈백"];
  const { equipped } = availableDecor(items, 0, () => false);
  expect(equipped).toEqual(["빈백", "flip:빈백"]);
});

it("게임을 깨고 별 기준을 채운 실제 장착품과 배치 방향은 유지한다", () => {
  const items = ["자물쇠", "노리개", "선글라스", "flip:자물쇠", "돈까스 접시"];
  const { equipped } = availableDecor(items, 5, (code) => code === "1-1");
  expect(equipped).toEqual(["자물쇠", "노리개", "flip:자물쇠"]);
});
