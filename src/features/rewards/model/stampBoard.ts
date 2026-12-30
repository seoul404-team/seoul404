// 스탬프 기판은 177 × 216칸 도트로 그린다. 한 칸은 캔버스 2px이고 가운데 칩의 중심은 (88.5, 106.5)이다.
type Point = readonly [number, number];
type Path = Point[];
export type BoardArt = { stamps: HTMLImageElement[]; empties: HTMLImageElement[]; popo?: HTMLCanvasElement };
export type BoardView = {
  time: number;
  // 새로 찍히는 챕터. 다시 보는 화면이면 0이다.
  fresh: number;
  stamped: (chapter: number) => boolean;
  cleared: (chapter: number, index: number) => boolean;
  next: (chapter: number, index: number) => boolean;
  // 스탬프를 다 모았으면 가는 회로까지 켠다.
  full: boolean;
  moving: boolean;
  glow: string;
};

export const boardSize = { width: 354, height: 432 };
// 초 단위: 복구 중 → 막대가 칩으로 벌어지고 스탬프가 차오름 → 선이 이어짐 → 스탬프가 찍힘 → 끝
export const beats = { boot: 1.1, wire: 1.5, hit: 3.1, end: 4.8 };
// 마지막 스탬프는 찍히자마자 그 자리에서 색이 터져 기판을 채우고, 완성된 기판이 열린다.
export const finale = { fill: 3.2, open: 3.8, end: 5.2 };
const spread = 420;
const lineSpeed = 130;
// 처음에 화면이 지지직거리는 시간
const glitch = 0.32;
const fps = 12.5;
export const frameTime = 1000 / fps;

const off = "#4c4c50", trace = "#36383e", via = "#45474e", plate = "#17181b", screw = "#3d3d41";
const mirror = (path: Path): Path => path.map(([x, y]) => [176 - x, y]);
const upper: Path[] = [
  [[68, 88], [47, 88], [37, 78], [37, 64]],
  [[68, 93], [42, 93], [32, 83], [32, 64]],
  [[68, 98], [37, 98], [27, 88], [27, 64]],
];
const lower: Path[] = [
  [[68, 123], [50, 123], [40, 133], [40, 144]],
  [[68, 118], [45, 118], [35, 128], [35, 144]],
  [[68, 113], [40, 113], [30, 123], [30, 144]],
  [[68, 108], [35, 108], [25, 118], [25, 144]],
];
// 칩에서 스탬프로 가는 굵은 선. 선 하나가 게임 하나다.
const lines: Path[][] = [
  upper,
  upper.map(mirror),
  lower.slice(0, 3).map(mirror),
  [83, 88, 93].map((x) => [[x, 124], [x, 168]]),
  lower,
];
const rings: Point[][] = [
  [[37, 69], [32, 74], [27, 79]],
  [[139, 69], [144, 74], [149, 79]],
  [[136, 139], [141, 134], [146, 129]],
  [[83, 152], [88, 145], [93, 138]],
  [[40, 139], [35, 134], [30, 129], [25, 124]],
];
export const seats: Point[] = [[32, 48], [144, 48], [144, 160], [88, 184], [32, 160]];
// 바탕에 깔리는 가는 회로
const side: Path[] = [
  [[68, 103], [20, 103], [10, 93], [10, 26]],
  [[73, 88], [73, 72], [55, 54], [55, 46], [62, 39]],
  [[78, 124], [78, 142], [58, 162], [58, 190]],
  [[73, 124], [73, 133], [54, 152]],
];
const loose: Path = [[10, 112], [10, 190], [20, 200], [60, 200]];
const back: Path[] = [
  ...side,
  ...side.map(mirror),
  [[78, 88], [78, 59], [68, 49], [68, 32]],
  [[83, 88], [83, 40]],
  [[93, 88], [93, 52], [98, 47], [98, 30]],
  [[98, 88], [98, 64], [107, 55], [107, 44]],
];

function dots(path: Path): Path {
  const out: Path = [path[0]];
  path.slice(1).forEach(([toX, toY], i) => {
    const [x, y] = path[i];
    const steps = Math.max(Math.abs(toX - x), Math.abs(toY - y));
    for (let k = 1; k <= steps; k++) out.push([x + Math.sign(toX - x) * k, y + Math.sign(toY - y) * k]);
  });
  return out;
}
const lineDots = lines.map((group) => group.map(dots));
const backDots = [...back.map((path) => ({ path: dots(path), late: 0 })), ...[loose, mirror(loose)].map((path) => ({ path: dots(path), late: 45 }))];

// 같은 순간에는 늘 같은 모양이 나오도록 정해진 난수를 쓴다.
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const tints = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();
function tint(image: HTMLImageElement, color: string) {
  const saved = tints.get(image) ?? new Map<string, HTMLCanvasElement>();
  tints.set(image, saved);
  const made = saved.get(color);
  if (made) return made;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.drawImage(image, 0, 0, 64, 64);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, 64, 64);
  saved.set(color, canvas);
  return canvas;
}

// 스탬프 모양 그대로 퍼지는 선. 세모도 둘레가 고르게 벌어지도록 무게중심에서 키우고, 2px 도트로 보이게 절반 크기로 그린다.
function wave(image: HTMLImageElement, color: string, scale: number) {
  const shape = tint(image, color);
  const { data } = shape.getContext("2d")!.getImageData(0, 0, 64, 64);
  let count = 0, sumX = 0, sumY = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 128) continue;
    count++;
    sumX += (i >> 2) % 64;
    sumY += i >> 8;
  }
  const midX = sumX / count, midY = sumY / count;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const g = canvas.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const put = (size: number) => g.drawImage(shape, 32 + midX / 2 - (midX * size) / 2, 32 + midY / 2 - (midY * size) / 2, 32 * size, 32 * size);
  put(scale);
  g.globalCompositeOperation = "destination-out";
  put(scale - 0.24);
  return canvas;
}

// 게임에서 쓰는 포포 그림(30 × 26도트 여덟 칸). 검정 포포의 흰 테두리는 스티커처럼 떠 보여서 포포 색으로 바꾼다.
export function readPopo(image: HTMLImageElement, outline?: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 26;
  const g = canvas.getContext("2d");
  if (!g) return;
  g.drawImage(image, 0, 0);
  if (!outline) return canvas;
  const { data } = g.getImageData(0, 0, 240, 26);
  const empty = (x: number, y: number) => x < 0 || y < 0 || x > 239 || y > 25 || data[(y * 240 + x) * 4 + 3] < 128;
  g.fillStyle = outline;
  for (let y = 0; y < 26; y++) for (let x = 0; x < 240; x++) {
    const white = !empty(x, y) && data[(y * 240 + x) * 4] > 200 && data[(y * 240 + x) * 4 + 2] > 200;
    if (white && [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => empty(x + dx, y + dy)))) g.fillRect(x, y, 1, 1);
  }
  return canvas;
}

export function drawBoard(g: CanvasRenderingContext2D, art: BoardArt, view: BoardView) {
  const { time, fresh, glow } = view;
  const frame = Math.floor(time * fps);
  const boot = time - beats.boot;
  const hit = time - beats.hit;
  // 새로 찍는 화면에서는 기판이 색으로 가득 찬 사이에 켜지고, 다시 보는 화면에서는 처음부터 켜져 있다.
  const open = view.full && fresh ? time - finale.open : -1;
  const lit = view.full && (!fresh || open >= 0);
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x * 2, y * 2, w * 2, h * 2);
  };
  const dot = ([x, y]: Point, color: string) => {
    box(x - 1, y - 2, 3, 5, color);
    box(x - 2, y - 1, 5, 3, color);
    box(x, y, 1, 1, plate);
  };
  const ring = ([x, y]: Point, color: string) => {
    box(x - 1, y - 2, 4, 6, color);
    box(x - 2, y - 1, 6, 4, color);
    box(x, y, 2, 2, plate);
  };
  const spark = (path: Path, head: number, length: number) => {
    for (let k = 0; k < length; k++) {
      const point = path[head - k];
      if (!point) continue;
      if (k < 4) {
        g.globalAlpha = 0.28 - 0.05 * k;
        box(point[0] - 2, point[1] - 2, 6, 6, glow);
      }
      g.globalAlpha = 1 - k / length;
      box(point[0], point[1], 2, 2, "#fff");
    }
    g.globalAlpha = 1;
  };

  g.imageSmoothingEnabled = false;
  box(0, 0, 177, 216, plate);
  if (lit) {
    g.globalAlpha = 0.09;
    box(0, 0, 177, 216, glow);
    g.globalAlpha = 1;
    for (const [x, y, w, h] of [[0, 0, 177, 2], [0, 214, 177, 2], [0, 0, 2, 216], [175, 0, 2, 216]]) box(x, y, w, h, glow);
  }
  for (const x of [7, 169]) for (const y of [7, 208]) dot([x, y], lit ? glow : screw);

  if (boot >= 0) {
    const reach = (time - beats.wire) * lineSpeed;
    backDots.forEach(({ path, late }) => {
      const count = Math.min(path.length, Math.floor(reach - late));
      if (count <= 0) return;
      // 가는 회로는 스탬프로 가는 굵은 선보다 살짝 어둡게 켠다.
      g.globalAlpha = lit ? 0.6 : 1;
      for (let k = 0; k < count; k++) box(path[k][0], path[k][1], 1, 1, lit ? glow : trace);
      g.globalAlpha = 1;
      if (late) dot(path[0], lit ? glow : via);
      if (count === path.length) dot(path[count - 1], lit ? glow : via);
      else box(path[count - 1][0] - 1, path[count - 1][1] - 1, 3, 3, glow);
    });
    lineDots.forEach((group, c) => group.forEach((path, i) => {
      const isNew = c + 1 === fresh;
      const color = !isNew && view.cleared(c + 1, i) ? glow : view.next(c + 1, i) ? "#fff" : off;
      const ringAt = path.findIndex(([x, y]) => x === rings[c][i][0] && y === rings[c][i][1]);
      const count = Math.min(path.length, Math.floor(reach));
      for (let k = 0; k < count; k++) box(path[k][0], path[k][1], 2, 2, color);
      if (count > ringAt) ring(rings[c][i], color);
      const run = isNew ? Math.floor(((hit + 0.75 - i * 0.1) / 0.5) * path.length) : 0;
      if (run > 0) {
        for (let k = 0; k < Math.min(run, path.length); k++) box(path[k][0], path[k][1], 2, 2, glow);
        if (run > ringAt) ring(rings[c][i], glow);
        if (run < path.length + 4) spark(path, run, 12);
      }
      // 다 켜진 뒤에는 이어진 선에만 빛이 가끔 지나간다.
      if (view.moving && hit > 1 && i === c % 2 && (isNew || color === glow)) {
        const pass = ((time + c * 0.53) % 2.4) / 0.7;
        if (pass < 1.2) spark(path, Math.floor(pass * path.length), 9);
      }
    }));
    // 색이 걷힐 때는 스탬프와 칩이 먼저 위로 올라온다.
    if (open >= 0) flood();
    drawStamps();
    drawChip();
    if (open < 0) flood();
  }
  // 지지직은 처음과 스탬프가 찍힐 때만 짧게 준다. 계속 깜빡이면 정신없다.
  if (view.moving && (time < glitch || (fresh && hit >= 0 && hit < 0.16))) tear(time < glitch ? 14 : 4);

  // 방금 찍힌 스탬프에서 터진 색이 도트로 퍼져 기판을 가득 채우고, 칩에서부터 걷힌다.
  function flood() {
    if (!view.moving || !fresh || !view.full || time < finale.fill || open > 0.8) return;
    const [fromX, fromY] = open >= 0 ? [88, 106] : seats[fresh - 1];
    const reach = (time - finale.fill) * spread, clear = open * 240;
    for (let y = 0; y < 216; y += 6) for (let x = 0; x < 177; x += 6) {
      const far = Math.hypot(x + 3 - fromX, y + 3 - fromY) + noise(x * 3.7 + y) * 34;
      if (open >= 0 ? far > clear : far < reach) box(x, y, 6, 6, glow);
      else if (open < 0 && far < reach + 14) box(x + 2, y + 2, 2, 2, glow);
    }
  }

  function drawStamps() {
    seats.forEach(([x, y], i) => {
      const isNew = i + 1 === fresh;
      const on = isNew ? hit >= 0 : view.stamped(i + 1);
      const image = (on ? art.stamps : art.empties)[i];
      // 다 받기 전에 테두리를 만들면 빈 그림이 저장된다.
      if (!image?.complete || !image.naturalWidth) return;
      // 새로 찍힐 때 한 번, 다 모아서 기판이 열릴 때는 다섯 개가 같이 쿵 한다.
      const thump = open >= 0 ? open : isNew ? hit : -1;
      const size = thump >= 0 ? ([92, 80, 58][Math.floor(thump / 0.08)] ?? 64) : 64;
      const left = x * 2 - size / 2, top = y * 2 - size / 2;
      const shaking = view.moving && isNew && hit >= 0 && hit < 0.16;
      if (isNew && hit >= 0 && hit < 0.56) {
        const step = Math.floor(hit / 0.08);
        g.globalAlpha = Math.max(0, 0.8 - step * 0.11);
        g.drawImage(wave(image, glow, 1.3 + step * 0.17), x * 2 - 96, y * 2 - 96, 192, 192);
        g.globalAlpha = 1;
      }
      const put = (source: HTMLCanvasElement, dx = 0, dy = 0) => {
        for (let b = 0; b < 8; b++) {
          const slide = shaking ? Math.round((noise(frame * 3.1 + b * 7 + i) - 0.5) * 7) * 2 : 0;
          g.drawImage(source, 0, b * 8, 64, 8, left + dx + slide, top + dy + (b * size) / 8, size, size / 8);
        }
      };
      // 흐린 테두리로 자리를 먼저 보여주고, 아래에서 위로 도트가 차오른다.
      const rise = Math.min(1, Math.max(0, (boot - 0.16 - i * 0.08) / 0.4));
      if (rise < 1) {
        for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) put(tint(image, "#2b2c30"), dx, dy);
        put(tint(image, plate));
      }
      if (!rise) return;
      // 선이 닿는 순간 한 번만 살짝 밝아진다.
      const touch = time - beats.wire - Math.min(...lineDots[i].map((path) => path.length)) / lineSpeed;
      const touched = view.moving && touch >= 0 && touch < 0.2;
      const edge = tint(image, touched ? (on ? "#fff" : "#85868c") : on ? glow : "#3e3f43");
      g.save();
      g.beginPath();
      g.rect(0, top + size + 4 - Math.round(((size + 8) * rise) / 4) * 4, boardSize.width, size + 8);
      if (rise < 1) g.clip();
      for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4], [-2, -2], [2, -2], [-2, 2], [2, 2]]) put(edge, dx, dy);
      if (!on) put(tint(image, plate));
      g.globalAlpha = on ? 1 : 0.26;
      g.drawImage(image, left, top, size, size);
      g.globalAlpha = 1;
      g.restore();
      if (isNew && hit >= 0 && hit < 0.08) put(tint(image, "#fff"));
    });
  }

  function drawChip() {
    // 복구 막대가 있던 자리에서 위아래로 벌어지며 칩이 된다.
    const shape = [[88, 6, 115], [64, 12, 113], [48, 26, 109], [41, 36, 107]][Math.floor(boot / 0.08)];
    if (view.moving && shape) {
      const [w, h, y] = shape;
      const left = 88.5 - w / 2, top = y - h / 2;
      box(left, top, w, h, glow);
      if (h > 8) box(left + 2, top + 2, w - 4, h - 4, "#1d2024");
      return;
    }
    for (let i = 0; i < 8; i++) {
      if (i < 7) box(73 + i * 5, 83, 2, 47, glow);
      box(65, 88 + i * 5, 47, 2, glow);
    }
    box(68, 86, 41, 41, glow);
    box(70, 88, 37, 37, plate);
    box(72, 90, 33, 33, "#1d2024");
    if (!art.popo) return;
    const blink = view.moving && hit > 1 && time % 3.2 < 0.16;
    const jump = open >= 0 ? open : hit;
    const hop = view.moving && fresh && jump >= 0 ? ([0, 4, 8, 8, 4][Math.floor(jump / 0.08)] ?? 0) : 0;
    // 칩이 다 열리면 포포도 아래에서부터 켜진다.
    const rows = view.moving ? Math.min(26, Math.ceil(((boot - 0.32) / 0.24) * 26)) : 26;
    if (rows > 0) g.drawImage(art.popo, blink ? 30 : 0, 26 - rows, 30, rows, 132, 164 + (26 - rows) * 3 - hop, 90, rows * 3);
  }

  // 404 지지직: 화면을 가로로 찢고 조각을 흩뿌린다.
  function tear(count: number) {
    const { width } = boardSize;
    for (let b = 0; b < 7; b++) {
      const y = Math.floor(noise(frame + b * 13) * 200) * 2;
      const h = (2 + Math.floor(noise(frame * 2 + b) * 9)) * 2;
      g.drawImage(g.canvas, 0, y, width, h, Math.round((noise(frame * 7 + b * 3) - 0.5) * 14) * 2, y, width, h);
    }
    g.globalAlpha = 0.75;
    for (let b = 0; b < count; b++) {
      box(Math.floor(noise(frame * 3 + b) * 170), Math.floor(noise(frame * 5 + b * 9) * 214),
        2 + Math.floor(noise(b + frame) * 12), b % 3 ? 1 : 2, noise(b * 3 + frame) > 0.6 ? glow : "#6b6b70");
    }
    g.globalAlpha = 1;
  }
}
