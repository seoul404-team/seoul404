import type { Placement, Room } from "../../progress";
import { dimensions, displayItem, isRug, onWall, stage } from "./room";
import type { PopoPose } from "../ui/popoUnified";

export type Moment = Placement & { pose: PopoPose; ms: number };
type Obstacle = { x: number; y: number; w: number; h: number };

// 격자 위의 발 위치로 경로를 정한다. 벽 장식과 러그는 통과하고 물건의 바닥 면만 막는다.
export function footprints(props: Room["props"], shelf: number, edge: number) {
  const blocks: Obstacle[] = [];
  for (const [name, p] of Object.entries(props)) {
    if (name === "포포" || onWall(name) || isRug(name) || name === "담요") continue;
    const [w, h] = dimensions(name);
    const { y } = displayItem(name, p, props, shelf, edge);
    const bottom = y + h / 2;
    if (bottom < 384) continue;
    const half = Math.min(17, h * .2);
    blocks.push({ x: p.x, y: bottom - half, w: w * .42 + 32, h: half + 8 });
  }
  return blocks;
}

const directions = [[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];

export function route(from: Placement, blocks: Obstacle[], depth: number, random = Math.random) {
  let best: Placement[] = [];
  let score = 0;
  const start = Math.floor(random() * 8);
  for (let i = 0; i < 8; i++) {
    const direction = (start + i) % 8;
    const [dx, dy] = directions[direction];
    const path: Placement[] = [];
    const length = 16 + Math.floor(random() * 25);
    for (let step = 1; step <= length; step++) {
      const x = from.x + dx * step * 3;
      const y = from.y + dy * (dx ? Math.round(step / 2) : step) * 3;
      if (x < 68 || x > stage.width - 68 || y < (x < 148 || x > 282 ? 354 : 333) || y > depth - 78) break;
      const blocked = blocks.some(b => {
        const clearance = (px: number, py: number) => Math.max(Math.abs(px - b.x) - b.w, Math.abs(py + 66 - b.y) - b.h);
        // 저장한 자리와 가구가 이미 겹치면 더 멀어지는 경로만 허용한다.
        const gap = clearance(x, y);
        return gap < 0 && gap <= clearance(from.x, from.y);
      });
      if (blocked) break;
      path.push({ x, y, direction });
    }
    const weight = Math.min(path.length, 24) * (.55 + random());
    if (path.length >= 9 && weight > score) { best = path; score = weight; }
  }
  return best;
}

export function* stroll(start: Placement, blocks: Obstacle[], depth: number, random = Math.random): Generator<Moment> {
  let at = start;
  const rest = (pose: PopoPose, ms: number) => ({ ...at, pose, ms });
  yield rest("blink", 140);
  yield rest("sit", 480);
  for (;;) {
    const path = route(at, blocks, depth, random);
    const action = random();
    const direction = path[0]?.direction ?? at.direction;
    const side = direction === 1 || direction === 2 || direction === 6 || direction === 7;
    const nap = side && action < .22;
    const stretch = side && !nap && action < .4;

    if (path.length || stretch) {
      // 네 발로 일어난 뒤 한 발씩 짚으며 가까운 쪽으로 방향을 튼다.
      yield rest("rise", 200);
      yield rest("stand", 180);
      const turn = (direction - at.direction + 8) % 8;
      const stride = turn <= 4 ? 1 : -1;
      for (let i = 0; i < Math.min(turn, 8 - turn); i++) {
        at = { ...at, direction: (at.direction + stride + 8) % 8 };
        yield rest(i % 2 ? 6 : 2, 155);
      }
      if (turn) yield rest("stand", 125);

      // 발을 내려놓는 프레임에서 멈춘다. 마지막 두 걸음은 살짝 늦춘다.
      const distance = path.length - path.length % 4;
      for (let i = 0; i < distance; i++) {
        at = path[i];
        yield rest((i + 1) % 8, i >= distance - 2 ? 145 : 120);
      }
      yield rest("stand", 320);
      if (stretch) {
        yield rest("stretch", 1150);
        yield rest("arch", 640);
        yield rest("stand", 380);
      }
      yield rest("rise", 190);
      yield rest("sit", 580);
    }

    if (nap) {
      yield rest("doze", 620);
      yield rest("sleep", 3000);
      yield rest("doze", 540);
      yield rest("sit", 380);
      yield rest("rise", 210);
      yield rest("stand", 290);
      yield rest("stretch", 1180);
      yield rest("stand", 380);
      yield rest("rise", 190);
    } else if (!stretch && action < .55) {
      yield rest("flick", 360);
      yield rest("sit", 420);
      yield rest("flick", 290);
    } else if (!stretch && action < .75) {
      yield rest("tilt", 960);
    } else if (!stretch) {
      yield rest("blink", 160);
      yield rest("sit", 390);
      yield rest("doze", 2600);
    }
    yield rest("sit", 1200 + Math.floor(random() * 1800));
    yield rest("blink", 140);
    yield rest("sit", 450);
  }
}
