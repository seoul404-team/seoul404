import type { Room, State } from "../../progress";
import { availableDecor } from "./decor";

const ribbon = "딸기 리본";

function starterRoom(): Room {
  const at = (x: number, y: number) => ({ x, y, direction: 0 });
  return {
    popoDirection: 1,
    props: {
      "원목 책상": at(374, 372),
      "대리석 사이드 테이블": at(167, 378),
      "포포의 캣타워": at(68, 357),
      "담요": at(260, 459),
      "딸기 우유 방석": at(86, 435),
      "딸기 케이크": at(175, 329),
      "구름 모양 주전자": at(392, 326),
      "토분": at(149, 327),
      "조개 진주 램프": at(383, 450),
      "포포": at(278, 399),
    },
  };
}

// 빈 방을 직접 저장한 경우도 사용자의 배치로 취급한다.
export function roomSetup(
  state: Pick<State, "room" | "equipped">,
  stars: number,
  cleared: (code: string) => boolean,
  stamps: number[],
) {
  const starter = !state.room && state.equipped.length === 0 ? starterRoom() : undefined;
  const items = starter
    ? [
        "살구 깅엄", "테라조", "월넛 우드", "한강", "저녁", "진열장 없음", "유리 선반",
        "체크 셔츠", ribbon, ...Object.keys(starter.props).filter(name => name !== "포포"),
      ]
    : state.equipped;
  const { owned, equipped } = availableDecor(items, stars, cleared, stamps);
  // 기본 리본은 착용한 채 저장할 수 있다. 벗고 저장한 뒤에는 원래 별 조건을 따른다.
  if ((starter || state.room) && items.includes(ribbon) && !owned.has(ribbon)) {
    owned.add(ribbon);
    equipped.push(ribbon);
  }
  return { owned, equipped, starter };
}
