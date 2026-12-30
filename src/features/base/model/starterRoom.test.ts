import { expect, it } from "vitest";
import { decor, periodOf } from "./decor";
import { roomSetup } from "./starterRoom";

it("탐사 모드는 항상 지구의 밤과 우주선으로 시작하며 보상 해금은 바꾸지 않는다", () => {
  const { equipped, room, owned } = roomSetup({ equipped: [] }, 0, () => false, []);
  expect(equipped).toEqual([
    "화이트 메탈", "은색 바닥", "미드나잇", "지구", "밤", "진열장 없음",
    "수면 캡슐", "별빛 접이식 작업대", "행성", "미니 로봇",
  ]);
  expect(owned.has("지구")).toBe(false);
  expect(owned.has("딸기 리본")).toBe(false);
  for (let hour = 0; hour < 24; hour++) {
    expect(periodOf(equipped, new Date(Date.UTC(2026, 11, 29, hour)))).toBe(4);
  }
  expect(room.popoDirection).toBe(1);
  expect(room.props.포포).toEqual({ x: 215, y: 366, direction: 0 });
});

it("자유 모드의 한강 노을과 꾸미기 아홉 점, 옷은 저장 전후로 동일하다", () => {
  const all = [1, 2, 3, 4, 5];
  const first = roomSetup({ equipped: [] }, 999, () => true, all, true);
  for (const name of ["살구 깅엄", "테라조", "월넛 우드", "한강", "저녁", "체크 셔츠", "딸기 리본"]) {
    expect(first.equipped).toContain(name);
  }
  expect(Object.keys(first.room.props)).toHaveLength(10);
  expect(first.room.props.포포).toEqual({ x: 278, y: 399, direction: 0 });
  expect(roomSetup(first, 999, () => true, all, true).room).toEqual(first.room);
});

it("저장된 방이 없으면 이미 착용한 소품과 획득한 기념품은 남긴다", () => {
  const state = { equipped: ["갓", "자물쇠", "flip:자물쇠", "드론", "벤치"] };
  const { equipped, room, owned } = roomSetup(state, 1, code => code === "1-1", []);
  for (const name of ["갓", "자물쇠", "화이트 메탈", "은색 바닥", "미드나잇", "지구", "밤", "진열장 없음"]) {
    expect(equipped).toContain(name);
  }
  expect(equipped.includes("딸기 리본")).toBe(false);
  expect(owned.has("딸기 리본")).toBe(false);
  expect(room.props.자물쇠.direction).toBe(4);
  expect(room.props.드론).toBeUndefined();
  expect(room.props.벤치).toBeUndefined();
  expect(state.equipped).toEqual(["갓", "자물쇠", "flip:자물쇠", "드론", "벤치"]);
});

it("기본 방을 저장하고 다시 열어도 배치가 바뀌거나 두 번 더해지지 않는다", () => {
  const first = roomSetup({ equipped: [] }, 0, () => false, []);
  const saved = roomSetup(first, 0, () => false, []);
  expect(saved.room).toEqual(first.room);
  expect([...saved.equipped].sort()).toEqual([...first.equipped].sort());
  expect(Object.keys(first.room.props)).toHaveLength(5);
});

it("예전 설정에 남은 벽지나 옷은 같은 종류의 기본값과 겹치지 않는다", () => {
  const state = { equipped: ["하늘색", "노란 우비", "밤", "빈백", "flip:빈백"] };
  const { equipped, room } = roomSetup(state, 0, () => false, []);
  for (const item of ["하늘색", "노란 우비", "밤", "은색 바닥"]) {
    expect(equipped).toContain(item);
  }
  for (const item of ["화이트 메탈", "체크 셔츠", "아침", "딸기 리본"]) {
    expect(equipped.includes(item)).toBe(false);
  }
  expect(room.props.빈백.direction).toBe(4);
  expect(equipped.filter(item => item === "빈백")).toHaveLength(1);
  expect(roomSetup({ equipped: [] }, 0, () => false, []).room.props.빈백).toBeUndefined();
});

it("사용자가 저장한 빈 방이나 다른 테마는 열 때 덮어쓰지 않는다", () => {
  const room = { props: {}, popoDirection: 2 };
  for (const equipped of [[], ["밤", "헤링본", "노란 우비"]]) {
    const next = roomSetup({ equipped, room }, 0, () => false, []);
    expect(next.equipped).toEqual(equipped);
    expect(next.room).toEqual(room);
    expect(next.owned.has("딸기 리본")).toBe(false);
  }
});

it("휴대폰에서는 별 없이도 모든 아이템을 쓰되 기본 방은 탐사선 그대로다", () => {
  const locked = roomSetup({ equipped: [] }, 0, () => false, []);
  const phone = roomSetup({ equipped: [] }, 0, () => false, [], false, true);
  expect(decor.flat().every(name => phone.owned.has(name))).toBe(true);
  expect(phone.equipped).toEqual(locked.equipped);
  expect(phone.room).toEqual(locked.room);
});
