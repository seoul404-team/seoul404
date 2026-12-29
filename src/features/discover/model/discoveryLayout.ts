import type { MapSize } from "./streetMap";

// 추천 시트와 하단 탭 뒤의 여백은 지도 조작 영역에서 제외한다.
export const mapFooter = 116;

export function discoveryLayout(size: MapSize) {
  const height = size.height + mapFooter;
  // 접어도 손잡이와 제목, 하단 탭 사이에 같은 여백이 남는다.
  const collapsed = height - 198;
  const headerOffset = Math.max(-26, Math.min(0, (height - 670) / 5));
  return {
    headerOffset,
    full: Math.round(height * .1),
    open: Math.min(Math.round(height * .5), collapsed - 40),
    collapsed,
    saved: Math.min(height - 110, Math.round(height * .4592)),
    summary: height - Math.min(336, Math.round(height * .64)),
    locked: Math.max(0, height - 442),
    reveal: height - Math.min(300, Math.round(height * .58)),
  };
}
