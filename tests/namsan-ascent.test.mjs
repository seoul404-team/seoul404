// @vitest-environment node
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import sharp from "sharp";

const root = "src/features/games/engine/";
const source = readFileSync(root + "stages/1-1.js", "utf8");

function stage() {
  let seed = 17;
  const math = Object.create(Math);
  math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32;
  const ctx = {
    Math: math, IM: {}, img: name => name, options: {}, games: [], LR: [], W: 354, H: 632, DOT: 354 / 215,
    coGoal() {}, clamp: (v, lo, hi) => Math.min(hi, Math.max(lo, v)),
    rnd: (lo, hi) => lo + (hi - lo) * math.random(),
  };
  runInNewContext(source.replace("games.push({", "globalThis.test = { zoneAt, gen, state: () => s }; games.push({"), ctx);
  ctx.games[0].init();
  return ctx.test;
}

it("상공부터 각 원화와 연결 그림이 맞물리고 얼음 행성 다음은 정거장으로 이어진다", async () => {
  const { zoneAt } = stage();
  const load = async name => {
    const { data, info } = await sharp(root + "media/" + name + ".webp").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return (x, y) => data.subarray((y * info.width + x) * 4, (y * info.width + x + 215) * 4);
  };
  const [orbit, sky] = await Promise.all([load("nmOrbit"), load("nmSky")]);
  const edge = (id, y) => orbit(((id - 1) % 2) * 215, Math.floor((id - 1) / 2) * 500 + y);
  const join = (a, b) => {
    let jumps = 0;
    for (let i = 0; i < 215 * 4; i += 4) {
      if (a[i+3] !== 255 || b[i+3] !== 255) throw Error("배경에 빈 줄이 있습니다.");
      if ([0, 1, 2].some(c => Math.abs(a[i+c] - b[i+c]) > 16)) jumps++;
    }
    // 별과 구름의 가장자리는 허용하되 화면 전체가 한 줄로 갈리면 실패한다.
    expect(jumps).toBeLessThan(215 / 2);
  };
  join(edge(2, 499), sky(0, 0));
  join(sky(0, 204), (await load("nmNight"))(0, 0));
  let zone = zoneAt(480);
  for (const scene of [3, 4, 6, 7, 8, 9, 5, 10, 6, 7]) {
    const next = zoneAt(zone.end);
    expect(next.scene).toBe(scene);
    const y = 205 + next.link * 320;
    join(edge(scene, 499), sky(0, y));
    join(sky(0, y + 319), edge(zone.scene, 0));
    zone = next;
  }
});

it("타워까지 원래 폭을 유지하고 상단의 좁은 발판도 점프와 좌우 이동 범위 안에 있다", () => {
  const { gen, state } = stage();
  const s = state();
  s.cam = -20 * 12000;
  gen();
  const path = s.P.filter(p => p.k !== "fragile" && p.k !== "ground");
  expect(path.filter(p => p.y >= -480 * 20).every(p => p.w === 96)).toBe(true);
  const high = path.filter(p => p.y < -3000 * 20);
  const moving = high.filter(p => p.vx);
  expect(moving.length / high.length).toBeGreaterThan(0.65);
  expect(high.every(p => p.w === 64 && p.x >= 0 && p.x + p.w <= 354)).toBe(true);
  expect(moving.every(p => Math.abs(p.vx) >= 210 && Math.abs(p.vx) <= 290)).toBe(true);
  expect(path.every((p, i) => !i || path[i-1].y - p.y <= 148)).toBe(true);
});
