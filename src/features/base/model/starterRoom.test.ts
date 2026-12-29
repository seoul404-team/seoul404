import { expect, it } from "vitest";
import { periodOf } from "./decor";
import { roomSetup } from "./starterRoom";

it("처음 방문하면 종일 한강 아침을 표시하고 포포 옆에 기본 세 점만 배치한다", () => {
  const { equipped, room, owned } = roomSetup({ equipped: [] }, 0, () => false, []);
  expect(equipped).toEqual([
    "살구 깅엄", "오크 마루", "기본 실버", "한강", "아침", "진열장 없음",
    "벽시계", "빈백", "포포의 캣타워",
  ]);
  expect(owned.has("딸기 리본")).toBe(false);
  for (let hour = 0; hour < 24; hour++) {
    expect(periodOf(equipped, new Date(Date.UTC(2026, 11, 29, hour)))).toBe(1);
  }
  expect(room.popoDirection).toBe(1);
  expect(room.props).toEqual({
    벽시계: { x: 71, y: 120, direction: 0 },
    빈백: { x: 71, y: 378, direction: 0 },
    "포포의 캣타워": { x: 359, y: 354, direction: 0 },
    포포: { x: 215, y: 366, direction: 0 },
  });
});

it("저장된 방이 없으면 이미 착용한 소품과 획득한 기념품은 남긴다", () => {
  const state = { equipped: ["갓", "자물쇠", "flip:자물쇠", "드론", "벤치"] };
  const { equipped, room, owned } = roomSetup(state, 1, code => code === "1-1", []);
  for (const name of ["갓", "자물쇠", "살구 깅엄", "오크 마루", "기본 실버", "한강", "아침", "진열장 없음"]) {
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
  expect(Object.keys(first.room.props)).toHaveLength(4);
});

it("예전 설정에 남은 벽지나 옷은 같은 종류의 기본값과 겹치지 않는다", () => {
  const state = { equipped: ["하늘색", "노란 우비", "밤", "빈백", "flip:빈백"] };
  const { equipped, room } = roomSetup(state, 0, () => false, []);
  for (const item of ["하늘색", "노란 우비", "밤", "오크 마루"]) {
    expect(equipped).toContain(item);
  }
  for (const item of ["살구 깅엄", "체크 셔츠", "아침", "딸기 리본"]) {
    expect(equipped.includes(item)).toBe(false);
  }
  expect(room.props.빈백.direction).toBe(4);
  expect(equipped.filter(item => item === "빈백")).toHaveLength(1);
  expect(roomSetup({ equipped: [] }, 0, () => false, []).room.props.빈백.direction).toBe(0);
});

it("이전 기본 테마에서 착용한 채 저장한 리본은 벗기 전까지 유지한다", () => {
  const room = { props: { 포포: { x: 278, y: 399, direction: 0 } }, popoDirection: 1 };
  const equipped = ["테라조", "저녁", "체크 셔츠", "딸기 리본"];
  const saved = roomSetup({ room, equipped }, 0, () => false, []);
  expect(saved.room).toEqual(room);
  expect(saved.equipped).toEqual(equipped);
  expect(saved.owned.has("딸기 리본")).toBe(true);
  expect(roomSetup({ room, equipped: ["체크 셔츠"] }, 0, () => false, []).owned.has("딸기 리본")).toBe(false);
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
