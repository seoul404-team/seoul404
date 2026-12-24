// 게임 원화의 움직이는 요소. 201 × 1800 도트 좌표로 1초에 약 열 번 그린다.
export const mapWidth = 201;
export const mapHeight = 1800;

type Sprite = { x: number; y: number; w: number; h: number; sy: number };
const sprites = {
  ferry: { x: 40, y: 1257, w: 31, h: 15, sy: 0 },
  boat: { x: 108, y: 1280, w: 19, h: 11, sy: 15 },
  whiteCar: { x: 19, y: 1171, w: 18, h: 16, sy: 26 },
  redCar: { x: 58, y: 1167, w: 20, h: 16, sy: 42 },
  truck: { x: 101, y: 1167, w: 18, h: 16, sy: 58 },
  greenCar: { x: 119, y: 1171, w: 19, h: 16, sy: 74 },
  taxi: { x: 159, y: 1173, w: 19, h: 14, sy: 90 },
  cableCar: { x: 165, y: 1560, w: 15, h: 13, sy: 104 },
  cloud1: { x: 10, y: 56, w: 31, h: 20, sy: 117 },
  cloud2: { x: 128, y: 76, w: 43, h: 26, sy: 137 },
  deer1: { x: 45, y: 919, w: 8, h: 7, sy: 200 },
  deer2: { x: 69, y: 915, w: 8, h: 7, sy: 207 },
  deer3: { x: 57, y: 926, w: 8, h: 7, sy: 214 },
  deer4: { x: 51, y: 935, w: 8, h: 7, sy: 221 },
} satisfies Record<string, Sprite>;
type SpriteName = keyof typeof sprites;

type Lamp = { pixels: number[]; kind: "bulb" | "neon" | "window"; phase: number; speed: number };
type Dot = [x: number, y: number];

// 같은 입력에는 늘 같은 값이 나오는 난수
const noise = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// 원화의 색을 읽어 반짝일 별, 물결, 불빛의 위치를 찾는다.
function readMap(data: Uint8ClampedArray, night: boolean) {
  const stars: Dot[] = [], water: Dot[] = [], lamps: Lamp[] = [];
  const mask = new Uint8Array(mapWidth * mapHeight);
  for (let y = 0; y < mapHeight; y++)
    for (let x = 0; x < mapWidth; x++) {
      const p = y * mapWidth + x;
      const r = data[p * 4], g = data[p * 4 + 1], b = data[p * 4 + 2];
      if (y < 140 && r > 170 && g > 170 && b > 170) stars.push([x, y]);
      else if (r > 215 && g > 140 && b < 150 && (night || (y > 555 && y < 680) || y < 430)) mask[p] = 1;
      else if (y < 430 && ((r > 200 && b > 140 && g < 120) || (g > 190 && b > 190 && r < 130))) mask[p] = 2;
      if (y > 1244 && y < 1293 && ((x > 26 && x < 152) || x > 171) && b > r + 40 && b > 90) water.push([x, y]);
    }
  const seen = new Uint8Array(mask.length);
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p] || seen[p]) continue;
    const stack = [p], pixels: number[] = [];
    seen[p] = 1;
    while (stack.length) {
      const q = stack.pop()!, x = q % mapWidth;
      pixels.push(q);
      for (const step of [1, -1, mapWidth, -mapWidth]) {
        const k = q + step;
        if (k < 0 || k >= mask.length || seen[k] || mask[k] !== mask[p]) continue;
        if ((step === 1 && x === mapWidth - 1) || (step === -1 && x === 0)) continue;
        seen[k] = 1;
        stack.push(k);
      }
    }
    const neon = mask[p] === 2;
    const limit = neon ? 80 : p < 430 * mapWidth ? 30 : 12;
    if (pixels.length <= limit)
      lamps.push({
        pixels,
        kind: neon ? "neon" : pixels.length <= 2 ? "bulb" : "window",
        phase: Math.random() * 200,
        speed: 0.6 + Math.random() * 0.8,
      });
  }
  return { stars, water, lamps };
}

// 한강 드론쇼의 대형: 격자, 하트, 별, 동그라미
function formation(shape: number, i: number): Dot {
  const cx = 120, cy = 1254, u = (i / 36) * Math.PI * 2;
  switch (shape % 4) {
    case 0:
      return [cx - 15 + (i % 6) * 6, cy - 13 + Math.floor(i / 6) * 5];
    case 1:
      return [
        cx + 14.4 * Math.sin(u) ** 3,
        cy - (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 0.85,
      ];
    case 2: {
      const j = i % 10, inner = j % 2 === 1;
      const v = (j / 10) * Math.PI * 2 - Math.PI / 2, t = Math.floor(i / 10) / 4;
      const from = inner ? 6 : 15, to = inner ? 15 : 6;
      const x = from * Math.cos(v), y = from * Math.sin(v);
      return [
        cx + x + (to * Math.cos(v + Math.PI / 5) - x) * t,
        cy + y + (to * Math.sin(v + Math.PI / 5) - y) * t,
      ];
    }
    default:
      return [cx + 14 * Math.cos(u), cy + 12 * Math.sin(u)];
  }
}

type Images = { map: HTMLImageElement; motion: HTMLImageElement; popo: HTMLImageElement };

export function createMapMotion(canvas: HTMLCanvasElement, images: Images, night: boolean) {
  const base = document.createElement("canvas");
  base.width = canvas.width = mapWidth;
  base.height = canvas.height = mapHeight;
  const source = base.getContext("2d", { willReadFrequently: true });
  const context = canvas.getContext("2d");
  if (!source || !context) return null;
  const g = context;
  source.drawImage(images.map, 0, 0);
  const { data } = source.getImageData(0, 0, mapWidth, mapHeight);
  const { stars, water, lamps } = readMap(data, night);
  const colorAt = (p: number, r = 1, gb = 1, b = gb) =>
    `rgb(${data[p * 4] * r | 0},${data[p * 4 + 1] * gb | 0},${data[p * 4 + 2] * b | 0})`;
  // 을지로 물길(689~701줄)의 물 무늬
  const canal = Array.from({ length: 13 }, (_, j) =>
    Array.from({ length: mapWidth }, (_, x) => colorAt((689 + j) * mapWidth + x)));
  const deer = (["deer1", "deer2", "deer3", "deer4"] as const).map((name, i) => {
    const { x, y } = sprites[name];
    return { name, x, y, toX: x, toY: y, wait: 20 + i * 13, flip: false };
  });
  let puffs: { x: number; y: number; age: number; drift: number }[] = [];
  let t = 0;

  const dot = (x: number, y: number, color: string, w = 1, h = 1) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const sprite = (name: SpriteName, x: number, y: number = sprites[name].y, flip = false) => {
    const { w, h, sy } = sprites[name];
    g.save();
    g.translate(Math.round(x) + (flip ? w : 0), Math.round(y));
    if (flip) g.scale(-1, 1);
    g.drawImage(images.motion, 0, sy, w, h, 0, 0, w, h);
    g.restore();
  };
  // 제자리에서 출발해 화면 끝을 지나면 반대쪽에서 돌아온다.
  const pass = (name: SpriteName, speed: number) => {
    const { x, w } = sprites[name], loop = mapWidth + w + 12;
    sprite(name, ((x + w + t * speed) % loop + loop) % loop - w - 6);
  };

  function sky() {
    stars.forEach(([x, y], i) => {
      const phase = (i * 14 + t) % 70;
      if (phase >= 3) return;
      dot(x, y, "#fff");
      if (phase !== 1) return;
      dot(x - 1, y, "rgba(255,255,255,.55)", 3);
      dot(x, y - 1, "rgba(255,255,255,.55)", 1, 3);
    });
    const age = t % 80, turn = Math.floor(t / 80);
    if (age < 9) {
      const x = 40 + noise(turn) * 150, y = 8 + noise(turn + 9) * 50;
      for (let j = 0; j < 6; j++)
        dot(x - age * 4 + j * 2, y + age * 2 - j, `rgba(255,250,220,${1 - j / 6})`);
    }
    pass("cloud1", 0.12);
    pass("cloud2", 0.08);
  }

  function river() {
    if (water.length)
      for (let k = 0; k < 16; k++) {
        const [x, y] = water[Math.floor(noise(t * 31 + k) * water.length)];
        dot(x, y, night ? "#f5d78a" : "#eaf8ff");
      }
    // 배는 다리 아래로 지나간다.
    g.save();
    g.beginPath();
    g.rect(27, 1240, 125, 60);
    g.rect(172, 1240, 29, 60);
    g.clip();
    pass("ferry", 0.35);
    pass("boat", -0.5);
    g.restore();
  }

  function drones() {
    const shape = Math.floor(t / 60), a = Math.min(1, (t % 60) / 18), ease = a * a * (3 - 2 * a);
    for (let i = 0; i < 36; i++) {
      const from = formation(shape + 3, i), to = formation(shape + 4, i);
      const x = from[0] + (to[0] - from[0]) * ease, y = from[1] + (to[1] - from[1]) * ease;
      const blink = ((i + t) >> 3) % 2;
      if (night) {
        dot(Math.round(x) - 1, Math.round(y) - 1, "rgba(255,226,122,.28)", 3, 3);
        dot(x, y, blink ? "#fff3b8" : "#ffd25a");
      } else {
        dot(x, y, "#2d2f45");
        dot(x + 1, y, blink ? "#ffb347" : "#ff7a3c");
      }
    }
  }

  function lights(top: number, bottom: number) {
    const paint = (lamp: Lamp, color: (p: number) => string) => {
      for (const p of lamp.pixels) dot(p % mapWidth, Math.floor(p / mapWidth), color(p));
    };
    for (const lamp of lamps) {
      const y = Math.floor(lamp.pixels[0] / mapWidth);
      if (y < top - 2 || y > bottom + 2) continue;
      if (lamp.kind === "bulb") {
        if (Math.sin((t + lamp.phase) * 0.35 * lamp.speed) > 0.82) paint(lamp, () => "#fff7cf");
      } else if (lamp.kind === "neon") {
        if ((t * lamp.speed + lamp.phase) % 90 < 3) paint(lamp, (p) => colorAt(p, 0.35, 0.35, 0.4));
      } else if ((t * lamp.speed + lamp.phase) % 160 < 7) paint(lamp, (p) => colorAt(p, 0.42, 0.42, 0.5));
    }
  }

  // 코엑스 전광판은 8초마다 파도, 포포, 지구로 바뀐다.
  function billboard() {
    const scene = Math.floor(t / 80) % 3, k = t % 80, left = 39, top = 1076, w = 42, h = 32;
    if (scene === 0) {
      if ((t >> 2) % 2) g.drawImage(base, left, 1088, w, 19, left, 1089, w, 19);
    } else {
      dot(left, top, scene === 1 ? "#0e1d45" : "#060f26", w, h);
      for (let j = 0; j < 9; j++)
        if ((j * 5 + t) % 12 < 9)
          dot(left + 1 + noise(j * 3 + scene) * 40, top + 1 + noise(j * 7 + scene) * 30, "#cfe6ff");
    }
    if (scene === 1) {
      const pose = (t >> 2) % 2 ? 60 : 0, y = top + 5 - Math.round(Math.abs(Math.sin(k * 0.2)) * 2);
      g.globalAlpha = 0.45;
      g.drawImage(images.popo, pose, 0, 30, 26, left + 8, y + 2, 30, 26);
      g.globalAlpha = 1;
      g.drawImage(images.popo, pose, 0, 30, 26, left + 6, y, 30, 26);
    }
    if (scene === 2) {
      const r = 11;
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) {
          const q = x * x + y * y;
          if (q > r * r) continue;
          const lon = Math.asin(x / Math.sqrt(r * r - y * y + 0.01)) + t * 0.06, lat = y / r;
          const land = Math.sin(lon * 3 + lat * 2) + Math.sin(lon * 5 - lat * 4) * 0.6 + lat * lat > 0.6;
          const shade = x > 4;
          dot(left + 21 + x, top + 16 + y, q > (r - 1) ** 2 ? "#9fd4ff"
            : land ? (shade ? "#2f8f4a" : "#4fbf6a") : shade ? "#1f5fae" : "#2f7fd8");
        }
    }
    if (scene > 0 && k < 2) dot(left, top, "rgba(255,255,255,.6)", w, h);
  }

  function stream() {
    const offset = Math.floor(t * 0.4);
    // 돌다리, 다리, 동전 과녁은 원화를 그대로 둔다.
    const fixed = (x: number) => (x >= 55 && x <= 61) || (x >= 118 && x <= 139) || (x >= 158 && x <= 192);
    canal.forEach((row, j) => {
      for (let x = 0; x < mapWidth; x++) {
        if (fixed(x)) continue;
        const color = row[62 + (((x - offset) % 56) + 56) % 56];
        if (color !== row[x]) dot(x, 689 + j, color);
      }
    });
    for (let k = 0; k < 6; k++) {
      const x = Math.floor(noise(t * 3 + k) * mapWidth), y = 689 + Math.floor(noise(t * 5 + k * 7) * 13);
      if (!fixed(x) && !fixed(x + 1)) dot(x, y, night ? "#7fd6ff" : "#ece6ff", k % 2 ? 2 : 1);
    }
  }

  function forest() {
    for (const d of deer) {
      const { x: seedX, y: seedY, w, h } = sprites[d.name];
      if (d.wait > 0) {
        d.wait--;
        continue;
      }
      const dx = d.toX - d.x, dy = d.toY - d.y, left = Math.hypot(dx, dy);
      if (left < 0.3) {
        d.toX = 38 + noise(t + seedX) * (46 - w);
        d.toY = 911 + noise(t * 1.7 + seedY) * (30 - h);
        d.wait = 25 + Math.floor(noise(t + 3) * 50);
      } else {
        d.x += (dx / left) * 0.13;
        d.y += (dy / left) * 0.13;
        if (Math.abs(dx) > 0.2) d.flip = dx < 0;
      }
    }
    for (const d of [...deer].sort((a, b) => a.y - b.y))
      sprite(d.name, d.x, d.y - (d.wait === 0 && (t >> 1) % 2 ? 1 : 0), d.flip);
  }

  function popupStreet() {
    const clothes = ["#e8574a", "#4f8fd6", "#f2c14e", "#5bbf7a", "#9b7bd4", "#f08bb4", "#f4f1e8"];
    for (let i = 0; i < 9; i++) {
      const speed = (0.18 + noise(i) * 0.22) * (i % 2 ? 1 : -1), color = clothes[i % clothes.length];
      const x = ((noise(i + 40) * 220 + t * speed) % 220 + 220) % 220 - 10;
      const y = 706 + Math.floor(noise(i + 20) * 27);
      dot(x, y, "#3a2a20");
      dot(x, y + 1, "#f2c9a0");
      dot(Math.round(x) - 1, y + 2, color, 3, 2);
      dot(x, y + 4, night ? "#8c8ca6" : color);
      dot((t >> 1) % 2 ? x - 1 : x + 1, y + 5, "#2f2f45");
      dot(x, y + 5, "#2f2f45");
    }
  }

  function smoke() {
    for (const { x, y, age, drift } of puffs) {
      const r = age < 8 ? 0 : age < 24 ? 1 : 2, alpha = (1 - age / 60) * 0.9;
      const a = Math.round(x + age * (0.1 + drift) + Math.sin((age + x) * 0.25) * 0.6);
      const b = Math.round(y - age * 0.42);
      const color = night ? `rgba(150,160,185,${alpha})` : `rgba(236,236,232,${alpha})`;
      dot(a - r, b, color, 2 * r + 1);
      if (r) dot(a - r + 1, b - r, color, 2 * r - 1, 2 * r + 1);
    }
  }

  // 화면에 보이는 도트 줄(top~bottom)에 걸친 요소만 그린다.
  return (top: number, bottom: number) => {
    t++;
    const seen = (from: number, to: number) => to >= top - 8 && from <= bottom + 8;
    g.clearRect(0, 0, mapWidth, mapHeight);
    if (seen(0, 140)) sky();
    if (seen(1240, 1296)) river();
    if (seen(1165, 1188)) {
      pass("redCar", -1.1);
      pass("truck", -1.1);
      pass("whiteCar", 1.3);
      pass("greenCar", 1.3);
      pass("taxi", 1.3);
    }
    if (seen(1530, 1590)) {
      const dx = Math.round(Math.sin(t * 0.025) * 20), { x, y } = sprites.cableCar;
      sprite("cableCar", x + dx, y - Math.round((dx * 46) / 63));
    }
    if (seen(1570, 1580) && (night ? t % 16 < 8 : t % 30 < 4)) {
      dot(61, 1575, "#ff3b3b");
      if (night) dot(60, 1574, "rgba(255,70,70,.35)", 3, 3);
    }
    lights(top, bottom);
    if (seen(1076, 1108)) billboard();
    if (seen(689, 701)) stream();
    if (seen(1236, 1272)) drones();
    if (seen(905, 945)) forest();
    if (seen(700, 740)) popupStreet();
    if (t % 3 === 0) puffs.push({ x: 146 + noise(t) * 10, y: 1700, age: 0, drift: noise(t + 5) * 0.2 - 0.05 });
    puffs = puffs.filter((puff) => ++puff.age < 60);
    if (seen(1640, 1705)) smoke();
  };
}
