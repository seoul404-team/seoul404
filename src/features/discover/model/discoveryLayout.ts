import type { MapSize } from "./streetMap";

// 추천 시트와 하단 탭 뒤의 여백은 지도 조작 영역에서 제외한다.
export const mapFooter = 116;

export function discoveryLayout(size: MapSize) {
  const height = size.height + mapFooter;
  const headerOffset = Math.max(-26, Math.min(0, (height - 670) / 5));
  return {
    headerOffset,
    open: Math.min(344, Math.round(height * .3691)),
    collapsed: height - Math.min(175, Math.max(133, Math.round(height / 4) + 7)),
    saved: Math.min(height - 110, Math.round(height * .4592)),
    summary: height - Math.min(336, Math.round(height * .64)),
    locked: Math.max(0, height - 442),
    reveal: height - Math.min(300, Math.round(height * .58)),
  };
}
