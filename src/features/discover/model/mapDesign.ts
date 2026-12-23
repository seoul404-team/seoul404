import { tileSize, type View } from "./streetMap";

// 표준 타일은 도로명까지 한 장의 이미지다. 원본의 색 차이로 지형과 건물을
// 구분한 뒤 밝은 무채색으로 그린다. 글자·경계선은 주변 면의 명도를 따른다.
function surface(r: number, g: number, b: number) {
  if (g > 155 && g - r > 9 && g - b > 9) return 233; // 녹지
  if (b > 180 && b - r > 18 && g > r) return 218; // 하천
  if (r > 243 && g > 185 && r - b > 25) return 255; // 간선도로
  if (r > 185 && r < 230 && r - b > 8 && r > g && g > b) return 221; // 건물
  if (Math.min(r, g, b) > 249) return 255;
  if (Math.min(r, g, b) > 202) return 244;
  return 0;
}

export function styleMapTile(data: Uint8ClampedArray, width: number) {
  const tones = new Uint8Array(data.length / 4);
  for (let i = 0; i < tones.length; i++) {
    const at = i * 4;
    tones[i] = surface(data[at], data[at + 1], data[at + 2]);
  }
  for (let i = 0; i < tones.length; i++) {
    let gray = tones[i];
    if (!gray) {
      const col = i % width;
      const left = col >= 3 ? tones[i - 3] : 0;
      const right = col < width - 3 ? tones[i + 3] : 0;
      const up = tones[i - width * 3] || 0;
      const down = tones[i + width * 3] || 0;
      const count = Number(left > 0) + Number(right > 0) + Number(up > 0) + Number(down > 0);
      gray = count ? (left + right + up + down) / count : 240;
    }
    const at = i * 4;
    data[at] = data[at + 1] = data[at + 2] = gray;
  }
}

// map-design-only.js의 미터 단위 페이드를 Web Mercator 타일의 화면 픽셀로 환산한다.
// 넓은 지역에서도 도로를 읽을 수 있도록 가장 바깥쪽에 지도 농도의 65%를 남긴다.
export function mapFade(view: View) {
  const start = 1300, end = 2150;
  const world = tileSize * 2 ** view.zoom;
  const scale = world * Math.cosh(Math.PI * (1 - 2 * view.y / world)) / 40075016.686;
  const stops = [0, .25, .5, .75, 1].map(t => {
    const smooth = t * t * (3 - 2 * t);
    return `rgba(0,0,0,${1 - .35 * smooth}) ${(start + (end - start) * t) * scale}px`;
  });
  return `radial-gradient(circle at center, ${stops.join(", ")})`;
}
