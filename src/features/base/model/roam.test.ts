import { expect, it } from "vitest";
import { route, stroll } from "./roam";
import { motionFrame, type PopoPose } from "../ui/popoUnified";

const home = {x: 215, y: 366, direction: 1};

it("산책은 원래 배치와 가구를 보존하고 바닥 경계를 넘지 않는다", () => {
  const blocked = [{ x: 280, y: 438, w: 45, h: 50 }];
  const steps = stroll({...home}, blocked, 500, () => .66);
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const {x,y,pose} = steps.next().value!;
    expect(x >= 68 && x <= 362 && y <= 422 && y >= 333).toBe(true);
    expect(Math.abs(x - 280) >= 45 || Math.abs(y + 66 - 438) >= 50).toBe(true);
    seen.add(pose);
  }
  expect(seen).toContain("tilt");
  expect(seen).toContain("stand");
  expect(seen).toContain(7);
  expect(route(home, [], 500, () => .5).length).toBeGreaterThan(0);
});

it("기본과 7벌의 모든 방향과 동작에서 옷과 몸의 외곽이 일치한다", () => {
  const mask = (v: number, k: number, frame: PopoPose) => {
    const pixels = new Set<number>();
    for (const d of Object.values(motionFrame(v,k,frame))) {
      for (const [,x,y,w] of d.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
        if (+x + +w > 44 || +y >= 44) throw Error("격자 밖 도트");
        for(let i=0;i<+w;i++) pixels.add(+y * 44 + +x + i);
      }
    }
    return Array.from(pixels).sort((a,b) => a-b).join(",");
  };
  const poses: PopoPose[] = ["sit","blink","tilt","doze","flick","rise","stand",0,1,2,3,4,5,6,7,"stretch","arch","sleep"];
  for (let v = 0; v <= 4; v++) for (const f of poses) {
    const bare = mask(v,7,f);
    for(let k=0;k<7;k++) expect(mask(v,k,f)).toBe(bare);
  }
});

it("일어서거나 걸을 때 양쪽 발이 각각 바닥 가까이에 보인다", () => {
  const steps: PopoPose[] = ["rise", "stand", 0, 1, 2, 3, 4, 5, 6, 7];
  for (const pose of steps) for (let v = 0; v < 5; v++) {
    const paws = [new Set<number>(), new Set<number>()];
    const paths = motionFrame(v, 7, pose);
    const top = (pose === "rise" ? [38,40,40,36,38] : [36,38,38,34,36])[v];
    for (const [,x,y,w] of paths.currentColor.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
      if (+y >= top && +w >= 4) paws[+x < 22 ? 0 : 1].add(+y);
    }
    for (const paw of paws) {
      expect(paw.size).toBeGreaterThanOrEqual(3);
      expect(Math.max(...paw)).toBeGreaterThanOrEqual(39);
    }
    expect(Math.max(...paws[0], ...paws[1])).toBeGreaterThanOrEqual(41);
  }
});

it("산책 중에는 네 발로 일어난 뒤 한 방향씩 돌고, 발을 딛고 멈춘다", () => {
  const start = { ...home, direction: 0 };
  const steps = stroll(start, [], 500, () => .5);
  const next = () => steps.next().value!;
  let prev = next();
  let turns = 0;
  let landings = 0;
  for (let i = 0; i < 240; i++) {
    const frame = next();
    if (frame.direction !== prev.direction) {
      expect(prev.pose === "stand" || typeof prev.pose === "number").toBe(true);
      expect(typeof frame.pose).toBe("number");
      const turn = (frame.direction - prev.direction + 8) % 8;
      expect(turn === 1 || turn === 7).toBe(true);
      expect(frame.x).toBe(prev.x);
      expect(frame.y).toBe(prev.y);
      turns++;
    }
    if (frame.pose === "stand" && (prev.pose === 0 || prev.pose === 4)) landings++;
    prev = frame;
  }
  expect(turns).toBeGreaterThan(0);
  expect(landings).toBeGreaterThan(0);
});

it("작은 화면에서 하단 카드 위까지만 걷는다", () => {
  const scale = 375 / 430;
  const top = 410;
  const depth = Math.floor((top - 8) / scale);
  const steps = stroll(home, [], depth, () => .12);
  const positions = new Set();
  for (let i = 0; i < 200; i++) {
    const { x, y } = steps.next().value!;
    positions.add(x);
    expect((y + 66) * scale < top).toBe(true);
  }
  expect(positions.size).toBeGreaterThan(1);
});
