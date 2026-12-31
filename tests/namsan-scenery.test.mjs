// @vitest-environment node
import { expect, it } from "vitest";
import sharp from "sharp";

const read = async name => {
  const { data, info } = await sharp("src/features/games/engine/media/" + name + ".webp")
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return (x, y) => data.subarray((y * info.width + x) * 4, (y * info.width + x + 215) * 4);
};

// 별이나 구름의 윤곽은 허용하고, 화면 전체가 한 줄에서 갈리는 경우만 잡는다.
function checkEdge(above, below) {
  let changed = 0;
  for (let i = 0; i < 215 * 4; i += 4) {
    if (above[i + 3] !== 255 || below[i + 3] !== 255) throw Error("배경 경계에 투명한 픽셀이 있습니다.");
    for (let c = i; c < i + 3; c++) {
      if (Math.abs(above[c] - below[c]) > 16) {
        changed++;
        break;
      }
    }
  }
  expect(changed).toBeLessThan(215 / 2);
}

it("남산 하늘과 각 연결 그림 양끝이 원화와 이어진다", async () => {
  const [orbit, sky] = await Promise.all([read("nmOrbit"), read("nmSky")]);
  const edge = (scene, y) => orbit(((scene - 1) % 2) * 215, Math.floor((scene - 1) / 2) * 500 + y);
  checkEdge(edge(2, 499), sky(0, 0));
  for (let y = 1; y < 1160; y++) checkEdge(sky(0, y - 1), sky(0, y));
  // 마지막 연결은 얼음 행성(10)에서 다시 은하수(5)로 올라가는 구간이다.
  for (let i = 0; i < 9; i++) {
    const upper = i === 8 ? 5 : i + 3;
    checkEdge(edge(upper, 499), sky(215, i * 224));
    checkEdge(sky(215, i * 224 + 223), edge(i + 2, 0));
  }
});
