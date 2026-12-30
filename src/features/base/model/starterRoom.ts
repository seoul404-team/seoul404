import type { Room, State } from "../../progress";
import { availableDecor, slot } from "./decor";
import { arrange } from "./room";

const at = (x: number, y: number) => ({ x, y, direction: 0 });

const ship = {
  items: ["화이트 메탈", "은색 바닥", "미드나잇", "지구", "밤", "진열장 없음"],
  props: {
    "수면 캡슐": at(71, 354), "별빛 접이식 작업대": at(350, 366),
    행성: at(365, 329), "미니 로봇": at(137, 390), 포포: at(215, 366),
  },
};

const sunset = {
  items: ["살구 깅엄", "테라조", "월넛 우드", "한강", "저녁", "진열장 없음", "유리 선반", "체크 셔츠", "딸기 리본"],
  props: {
    "원목 책상": at(374, 372), "대리석 사이드 테이블": at(167, 378), "포포의 캣타워": at(68, 357),
    담요: at(260, 459), "딸기 우유 방석": at(86, 435), "딸기 케이크": at(175, 329),
    "구름 모양 주전자": at(392, 326), 토분: at(149, 327), "조개 진주 램프": at(383, 450), 포포: at(278, 399),
  },
};

export function roomSetup(
  state: Pick<State, "room" | "equipped">,
  stars: number,
  cleared: (code: string) => boolean,
  stamps: number[],
  openAll = false,
  unlocked = false,
) {
  const preset = openAll ? sunset : ship;
  const saved = state.room?.props && typeof state.room.props === "object" && !Array.isArray(state.room.props)
    ? state.room : undefined;
  const { owned, equipped } = availableDecor(state.equipped, stars, cleared, stamps, unlocked);
  // 탐사선에 딸린 지구 창은 저장 후에도 보인다. 직접 다시 고르는 권한은 기존 보상 규칙을 따른다.
  if (!openAll && state.equipped.includes("지구") && !equipped.some(n => slot(n) === 6)) equipped.push("지구");
  const layout: Room = saved ?? { popoDirection: 1, props: { ...preset.props } };
  if (!saved) {
    const chosen = new Set(equipped.map(slot));
    for (const name of preset.items) {
      if (!chosen.has(slot(name)) && (owned.has(name) || name === "지구")) equipped.push(name);
    }
    for (const name of Object.keys(layout.props)) {
      if (name !== "포포" && owned.has(name) && !equipped.includes(name)) equipped.push(name);
      if (equipped.includes("flip:" + name)) layout.props[name] = { ...layout.props[name], direction: 4 };
    }
  }
  return { owned, equipped, room: arrange(equipped, layout) };
}
