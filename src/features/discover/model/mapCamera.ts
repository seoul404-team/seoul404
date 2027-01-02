import type { MapSize, Pixel } from "./streetMap";

export function pitch(zoom: number) {
  const approach = Math.max(0, Math.min(1, (zoom - 13) / 2));
  const street = Math.max(0, Math.min(1, (zoom - 16) / 3));
  return 20 + 15 * approach + 5 * street;
}

// 북서쪽을 향해 도시를 내려다보는 고정 시점. 화면 위쪽으로 갈수록 멀어진다.
export const bearing = 18;
const cos = Math.cos(bearing * Math.PI / 180);
const sin = Math.sin(bearing * Math.PI / 180);

export function rotateGround(x: number, y: number) {
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

export function unrotateGround(x: number, y: number) {
  return { x: x * cos + y * sin, y: y * cos - x * sin };
}

export function mapCamera(zoom: number, { width, height }: MapSize) {
  const angle = pitch(zoom) * Math.PI / 180;
  const vertical = Math.cos(angle);
  const depth = Math.sin(angle) / (height * 1.65);
  const cx = width / 2, cy = height / 2;

  function screen(x: number, y: number) {
    const rotated = rotateGround(x, y);
    // 화면에서 멀리 떨어진 장소가 카메라 뒤에서 반전되어 나타나지 않게 한다.
    const scale = 1 / Math.max(0.5, 1 - rotated.y * depth);
    return { left: cx + rotated.x * scale, top: cy + rotated.y * vertical * scale };
  }

  function planeY(y: number) {
    return y / (vertical + depth * y);
  }

  function ground({ x, y }: Pixel) {
    const distance = planeY(y);
    return unrotateGround(x * (1 - depth * distance), distance);
  }

  // 핀 계산에는 문자열이 필요 없으므로 타일을 배치할 때만 CSS 변환을 만든다.
  function transform() {
    return `translate(${cx}px,${cy}px) matrix3d(${cos},${sin * vertical},0,${-sin * depth},${-sin},${cos * vertical},0,${-cos * depth},0,0,1,0,0,0,0,1) translate(${-cx}px,${-cy}px)`;
  }
  return { screen, ground, transform, depth, vertical, planeY };
}
