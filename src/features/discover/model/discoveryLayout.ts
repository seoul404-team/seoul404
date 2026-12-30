import type { MapSize } from "./streetMap";

// 추천 시트와 하단 탭 뒤의 여백은 지도 조작 영역에서 제외한다.
export const mapFooter = 116;

// 폰에서는 시안에 비워 둔 40px 대신 실제 상태 표시줄 높이를 쓴다. common.scss의 --screen-top과 같은 기준이다.
function phoneOffset() {
  if (!globalThis.matchMedia?.("(max-width: 32rem)").matches) return;
  const safeTop = globalThis.document
    ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--safe-top")) : 0;
  return Math.max(0, (safeTop || 0) - 18) - 40;
}

export function discoveryLayout(size: MapSize) {
  const height = size.height + mapFooter;
  // 접어도 손잡이와 제목, 하단 탭 사이에 같은 여백이 남는다.
  const collapsed = height - 198;
  const headerOffset = phoneOffset() ?? Math.max(-26, Math.min(0, (height - 670) / 5));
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
