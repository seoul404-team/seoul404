import { mapCamera, rotateGround } from "./mapCamera";
import type { MapPaintSize, View } from "./streetMap";

// 그려 둔 그림을 이보다 더 확대하거나 축소하면 흐려 보이므로 새로 그린다.
const zoomRange = 0.25;

// from에서 그린 그림의 땅이 to의 땅과 겹치게 하는 CSS 변환. 기준점은 화면 중앙이다.
export function shiftTransform(from: View, to: View, size: MapPaintSize) {
  const a = mapCamera(from.zoom, size), b = mapCamera(to.zoom, size);
  const k = 2 ** (to.zoom - from.zoom);
  const t = rotateGround(from.x * k - to.x, from.y * k - to.y);
  const lean = a.depth / a.vertical;
  // 화면을 지면으로 되돌리고, 지면에서 옮긴 뒤, 새 시점으로 다시 투영한다.
  const y = [k / a.vertical + t.y * lean, t.y];
  return `matrix3d(${[
    k, 0, 0, 0,
    t.x * lean, b.vertical * y[0], 0, lean - b.depth * y[0],
    0, 0, 1, 0,
    t.x, b.vertical * y[1], 0, 1 - b.depth * y[1],
  ].join(",")})`;
}

// 그려 둔 그림이 새 화면의 네 모서리까지 덮는지 확인한다. spare만큼 여유가 남아야 덮는 것으로 본다.
export function coversView(from: View, to: View, size: MapPaintSize, spare = 0) {
  if (Math.abs(to.zoom - from.zoom) > zoomRange) return false;
  const a = mapCamera(from.zoom, size), b = mapCamera(to.zoom, size);
  const { width, height, extraBottom = 0 } = size;
  const margin = (size.margin ?? 0) - spare;
  const k = 2 ** (from.zoom - to.zoom);
  return [-height / 2, height / 2 + extraBottom].every(y => [-width / 2, width / 2].every(x => {
    const ground = b.ground({ x, y });
    const { left, top } = a.screen((to.x + ground.x) * k - from.x, (to.y + ground.y) * k - from.y);
    return left >= -margin && left <= width + margin && top >= -margin && top <= height + extraBottom + margin;
  }));
}
