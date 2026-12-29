type Job = () => Promise<unknown>;

const limit = 6;
let active = 0;
const waiting: Job[] = [];

function next() {
  while (active < limit && waiting.length) {
    active++;
    // 빠르게 훑을 때는 지금 화면에 들어온 사진부터 받는다.
    void waiting.pop()!().finally(() => { active--; next(); });
  }
}

/** 목록 사진을 한 번에 몇 장씩만 받는다. 시작 전에 화면을 벗어나면 반환한 함수로 취소한다. */
export function queuePhoto(job: Job) {
  waiting.push(job);
  next();
  return () => {
    const index = waiting.indexOf(job);
    if (index >= 0) waiting.splice(index, 1);
  };
}
