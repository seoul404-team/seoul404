import type { Room, State } from "../../progress";
import { availableDecor, slot } from "./decor";
import { arrange } from "./room";

const starterTheme = ["살구 깅엄", "오크 마루", "기본 실버", "한강", "아침", "진열장 없음"];

// 430px 방 좌표계에서 각 원본 스프라이트의 중심점.
const starterRoom: Room = {
  popoDirection: 1,
  props: {
    벽시계: { x: 71, y: 120, direction: 0 },
    빈백: { x: 71, y: 378, direction: 0 },
    "포포의 캣타워": { x: 359, y: 354, direction: 0 },
    포포: { x: 215, y: 366, direction: 0 },
  },
};

// 이전 버전에서 편집 없이 저장한 저녁 방만 새 기본값으로 표시한다.
// 배치, 방향, 소지품 중 하나라도 다르면 직접 저장한 방으로 유지한다.
const eveningPositions: Record<string, [number, number]> = {
  "원목 책상": [374, 372], "대리석 사이드 테이블": [167, 378],
  "포포의 캣타워": [68, 357], 담요: [260, 459], "딸기 우유 방석": [86, 435],
  "딸기 케이크": [175, 329], "구름 모양 주전자": [392, 326], 토분: [149, 327],
  "조개 진주 램프": [383, 450], 포포: [278, 399],
};
const eveningItems = [
  "살구 깅엄", "테라조", "월넛 우드", "한강", "저녁", "진열장 없음", "유리 선반",
  "체크 셔츠", "딸기 리본", ...Object.keys(eveningPositions).filter(name => name !== "포포"),
];

function isEveningDefault(room: Room, items: string[]) {
  return room.popoDirection === 1 && items.length === eveningItems.length &&
    eveningItems.every(name => items.includes(name)) &&
    Object.keys(room.props).length === Object.keys(eveningPositions).length &&
    Object.entries(eveningPositions).every(([name, [x, y]]) => {
      const p = room.props[name];
      return p?.x === x && p.y === y && p.direction === 0;
    });
}

// 저장소는 사용자가 저장 버튼을 누를 때만 변경한다. 직접 저장한 빈 방도 보존한다.
export function roomSetup(
  state: Pick<State, "room" | "equipped">,
  stars: number,
  cleared: (code: string) => boolean,
  stamps: number[],
) {
  const saved = state.room?.props && typeof state.room.props === "object" && !Array.isArray(state.room.props)
    ? state.room : undefined;
  const previous = saved && isEveningDefault(saved, state.equipped);
  const { owned, equipped } = availableDecor(previous ? [] : state.equipped, stars, cleared, stamps);
  const layout = saved && !previous ? saved : { ...starterRoom, props: { ...starterRoom.props } };
  if (!saved || previous) {
    // 예전 착용·기념품 목록만 있어도 첫 방을 채운다. 같은 칸에 직접 고른 것은 우선한다.
    const chosen = new Set(equipped.map(slot));
    for (const name of starterTheme) {
      if (!chosen.has(slot(name)) && owned.has(name)) equipped.push(name);
    }
    for (const name of Object.keys(layout.props)) {
      if (name !== "포포" && owned.has(name) && !equipped.includes(name)) equipped.push(name);
      if (equipped.includes("flip:" + name)) layout.props[name] = { ...layout.props[name], direction: 4 };
    }
  }
  // 이전 기본 방에서 리본을 쓴 채 저장한 경우에만 별 조건을 예외 처리한다.
  const ribbon = "딸기 리본";
  if (saved && !previous && state.equipped.includes(ribbon) && !owned.has(ribbon)) {
    owned.add(ribbon);
    equipped.push(ribbon);
  }
  return { owned, equipped, room: arrange(equipped, layout) };
}
