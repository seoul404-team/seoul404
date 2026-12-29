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

// 빈 방을 직접 저장한 경우도 사용자의 배치로 취급한다.
export function roomSetup(
  state: Pick<State, "room" | "equipped">,
  stars: number,
  cleared: (code: string) => boolean,
  stamps: number[],
) {
  const { owned, equipped } = availableDecor(state.equipped, stars, cleared, stamps);
  const layout = state.room ?? { ...starterRoom, props: { ...starterRoom.props } };
  if (!state.room) {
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
  if (state.room && state.equipped.includes(ribbon) && !owned.has(ribbon)) {
    owned.add(ribbon);
    equipped.push(ribbon);
  }
  return { owned, equipped, room: arrange(equipped, layout) };
}
