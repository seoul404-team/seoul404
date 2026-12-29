import { expect, it, vi } from "vitest";
import { queuePhoto } from "./photoQueue";

it("한 번에 6장만 받고 나중에 들어온 사진을 먼저 받으며 취소한 사진은 받지 않는다", async () => {
  const done: (() => void)[] = [];
  const started: number[] = [];
  const cancels = Array.from({ length: 9 }, (_, i) => queuePhoto(() => {
    started.push(i);
    return new Promise<void>(resolve => done.push(resolve));
  }));
  expect(started).toEqual([0, 1, 2, 3, 4, 5]);
  cancels[7]();
  done[0]();
  await vi.waitFor(() => expect(started).toEqual([0, 1, 2, 3, 4, 5, 8]));
  done.slice(1).forEach(finish => finish());
  await vi.waitFor(() => expect(started).toEqual([0, 1, 2, 3, 4, 5, 8, 6]));
});
