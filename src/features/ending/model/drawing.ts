import { popoColors } from "../../../shared/assets/popo";
import type { Card, RecapData } from "./recap";
import { countText, dots, shortDay } from "./recap";

// 화면의 그림과 저장하는 이미지를 같은 코드로 그린다. 크기는 피그마 430 × 932 화면의 px이다.
type Pen = CanvasRenderingContext2D;
const ink = "#1c1c1e";
const image = (name: string) => `/v8/recap/${name}.webp`;

const wordmark = "/v8/profile/wordmark.svg";
// 여권 사진은 고른 포포 색을 따라간다. 검정은 원본 그림이다.
const portrait = (color: number) => image(color > 0 && popoColors[color] ? "photo-" + color : "photo");

// 받아 둔 그림. 움직이는 동안 매번 다시 기다리지 않도록 그리기 전에 모두 준비한다.
const pictures = new Map<string, HTMLImageElement>();
async function prepare(sources: string[]) {
  await Promise.all(sources.filter(src => !pictures.has(src)).map(async src => {
    const img = new Image();
    img.src = src;
    await img.decode();
    pictures.set(src, img);
  }));
}
function place(pen: Pen, src: string, x: number, y: number, width: number, height: number) {
  pen.drawImage(pictures.get(src)!, x, y, width, height);
}

// 로고 원본은 어두운 화면용 흰색이라, 종이 위에서 보이게 색을 입힌다.
const logos = new Map<string, HTMLCanvasElement>();
function logo(pen: Pen, x: number, y: number, width: number, color = ink) {
  let sheet = logos.get(color);
  if (!sheet) {
    sheet = document.createElement("canvas");
    sheet.width = 1216;
    sheet.height = 200;
    const tint = sheet.getContext("2d")!;
    tint.drawImage(pictures.get(wordmark)!, 0, 0, 1216, 200);
    tint.globalCompositeOperation = "source-in";
    box(tint, 0, 0, 1216, 200, color);
    logos.set(color, sheet);
  }
  pen.drawImage(sheet, x, y, width, width * 50 / 304);
}

// 움직임. now는 카드가 나온 뒤 지난 초이고, 저장할 때는 Infinity라 항상 마지막 모습이다.
const during = (now: number, from: number, length: number) => Math.max(0, Math.min(1, (now - from) / length));
const slow = (p: number) => 1 - (1 - p) ** 3;
// 목표를 살짝 지나쳤다가 돌아온다.
const spring = (p: number) => p === 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
const jolt = (now: number, from: number, length: number, size: number) =>
  now >= from && now < from + length ? (Math.floor((now - from) * 15) % 2 ? size : -size) : 0;

type Style = { size: number; weight?: number; color?: string; align?: CanvasTextAlign; font?: string; max?: number };
// 그리는 카드의 언어에 맞춘 글꼴. 카드마다 그리기 직전에 정한다.
let family = "Paperlogy";
function write(pen: Pen, text: string, x: number, y: number, { size, weight = 400, color = ink, align = "left", font = family, max }: Style) {
  pen.font = `${weight} ${size}px ${font}`;
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.textBaseline = "middle";
  // 번역이 길어 자리를 넘으면 max 너비에 맞춰 좁힌다.
  pen.fillText(text, x, y, max);
}

function wrap(pen: Pen, text: string, width: number) {
  return text.split("\n").flatMap(line => line.split(" ").reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && pen.measureText(last + " " + word).width <= width) lines[lines.length - 1] = last + " " + word;
    else lines.push(word);
    // 일본어와 중국어는 띄어쓰기가 없으므로 글자 사이에서 줄을 바꾼다.
    for (let long = lines.at(-1)!; pen.measureText(long).width > width && long.length > 1; long = lines.at(-1)!) {
      let cut = long.length - 1;
      while (cut > 1 && pen.measureText(long.slice(0, cut)).width > width) cut--;
      lines.splice(-1, 1, long.slice(0, cut), long.slice(cut));
    }
    return lines;
  }, []));
}

function box(pen: Pen, x: number, y: number, width: number, height: number, color: string) {
  pen.fillStyle = color;
  pen.fillRect(x, y, width, height);
}

const things = [
  ["hotteok", 35, 244, 123, 88], ["cable", 37, 108, 126, 126], ["tower", 157, 54, 88, 156.5],
  ["plate", 213, 136, 179.5, 172], ["lock", 241, 224, 130, 121], ["popo", 141, 210.5, 120, 127.5],
] as const;
const confetti = [
  [45, 32, "#ffe05c"], [337, 48, "#ff9ec4"], [81, 130, "#8fd3ff"], [357, 172, "#ffe05c"],
  [25, 202, "#d4fc4f"], [199, 18, "#ffffff"], [285, 0, "#8fd3ff"],
] as const;

// 상자가 두 번 덜컹하고 물건이 하나씩 튀어나온다. 포포는 한 박자 쉬고 마지막에 나온다.
function drawBox(pen: Pen, _: RecapData, now: number) {
  const party = slow(during(now, 2.05, 0.4));
  if (party) for (const [x, y, color] of confetti) box(pen, 200 + (x - 200) * party, 230 + (y - 230) * party, 8, 8, color);
  things.forEach(([name, x, y, width, height], i) => {
    const out = during(now, name === "popo" ? 1.85 : 0.75 + i * 0.18, 0.4);
    // 나오기 전에는 상자 뒤에 숨어 있다.
    if (out) place(pen, image(name), x, y + (1 - spring(out)) * Math.max(0, 310 - y), width, height);
  });
  const shake = jolt(now, 0.1, 0.2, 4) + jolt(now, 0.45, 0.2, 6);
  place(pen, image("box"), shake, 300 - Math.abs(shake), 400, 228);
}

// 서울행은 왼쪽, 고향행은 오른쪽에서 들어오고 포포가 고향행 위에 내려앉는다.
function drawTickets(pen: Pen, { dates, copy: { t } }: RecapData, now: number) {
  const caption = { size: 14, weight: 500, color: "#3a4a5c" };
  const first = slow(during(now, 0.1, 0.45));
  const second = slow(during(now, 0.5, 0.45));
  const fall = during(now, 1.05, 0.25);
  const thud = now >= 1.3 && now < 1.42 ? 4 : 0;
  place(pen, image("seoul"), 23 - (1 - first) * 430, 0, 384, 197);
  if (fall) place(pen, image("stretch"), 250, 206 - (1 - fall ** 2) * 330 + thud, 137, 108.5);
  place(pen, image("home"), 41 + (1 - second) * 430, 310 + thud, 348, 128);
  if (now >= 0.6) write(pen, t("arrived", shortDay(dates.start)), 42, 188, caption);
  if (now >= 1.5) write(pen, dates.end ? t("leaving", shortDay(dates.end)) : t("leavingNone"), 42, 460, caption);
}

// 여권 그림 안에서 스탬프 자리(100 × 100)의 왼쪽 위
export const marks = [[26, 314], [138, 314], [250, 314], [82, 434], [194, 434]] as const;
const stampAt = 1.25; // 표지가 다 넘어간 뒤(passport.scss의 rc-cover)
const markImage = (i: number, earned: boolean) => `/v8/${earned ? "stamp" : "empty"}-${i + 1}.webp`;

// 물결무늬 원화(712 × 517)는 476줄마다 되풀이된다. top에서 시작하는 무늬를 from부터 to까지 빈 곳 없이 잇는다.
function waves(pen: Pen, top: number, from: number, to: number) {
  for (let y = from; y < to;) {
    const row = ((y - top) * 2 + 476) % 476;
    const rows = Math.min(517 - row, (to - y) * 2);
    pen.drawImage(pictures.get(image("pattern"))!, 0, row, 712, rows, 10, y, 356, rows / 2);
    y += rows / 2;
  }
}

function drawPassport(pen: Pen, { color, dates, stamps, blank, copy: { t } }: RecapData, now: number) {
  const plain = (date: string) => date.slice(2).replaceAll("-", "");
  pen.beginPath();
  pen.roundRect(0, 0, 376, 576, 18);
  pen.fillStyle = "#1d2b5e";
  pen.fill();
  // 속지 모서리는 표지 안쪽 면(passport.scss)과 같은 둥글기다.
  pen.save();
  pen.beginPath();
  pen.roundRect(10, 10, 356, 556, 8);
  pen.clip();
  box(pen, 10, 10, 356, 264, "#fdf6ec");
  box(pen, 10, 274, 356, 292, "#fbf4e6");
  waves(pen, 12, 10, 274);
  waves(pen, 282, 274, 566);
  box(pen, 10, 260, 356, 14, "#0000000d");
  box(pen, 10, 274, 356, 14, "#0000000d");
  box(pen, 10, 202, 356, 58, "#ffffff8c");
  pen.restore();
  write(pen, t("passport"), 26, 32, { size: 13, weight: 700, color: "#1d2b5e" });
  logo(pen, 266, 24, 84, "#1d2b5e");
  place(pen, portrait(color), 26, 52, 104, 134);
  for (const [name, value, x, y] of [
    [t("name"), t("popoName"), 144, 57], [t("nation"), t("planet"), 144, 99], [t("number"), "M404-0001", 252, 99],
    [t("entry"), dots(dates.start), 144, 141], [t("exit"), dates.end ? dots(dates.end) : "-", 252, 141],
  ] as const) {
    write(pen, name, x, y, { size: 10, color: "#8a7f6d" });
    write(pen, value, x, y + 17, { size: 15, weight: 700 });
  }
  const code = { size: 13, weight: 500, color: "#2b2b2b" };
  write(pen, "P<FOFO<<SEOUL404<<<<<<<<<<<<<", 26, 219, code);
  write(pen, `M4040001<4FOF${plain(dates.start)}<<<${dates.end ? plain(dates.end) : "<<<<<<"}<<7`, 26, 241, code);
  write(pen, t("visas"), 26, 295, { size: 12, weight: 700, color: "#1d2b5e" });
  write(pen, "404", 344, 295, { size: 12, weight: 500, color: "#a3957c", align: "right" });
  // 받은 스탬프는 차례로 크게 내려와 찍힌다.
  marks.forEach(([x, y], i) => {
    const order = stamps.indexOf(i + 1);
    const press = order < 0 || blank ? 0 : during(now, stampAt + order * 0.24, 0.14);
    const mark = pictures.get(markImage(i, press > 0))!;
    const scale = 100 / Math.max(mark.naturalWidth, mark.naturalHeight) * (press ? 1.8 - 0.8 * press : 1);
    const [width, height] = [mark.naturalWidth * scale, mark.naturalHeight * scale];
    pen.drawImage(mark, x + (100 - width) / 2, y + (100 - height) / 2, width, height);
  });
}

// 많이 한 게임 여덟 개까지만 적고 나머지는 한 줄로 묶어, 작은 휴대폰에서도 한눈에 보이게 한다.
export function receiptRows({ rows, copy: { t } }: RecapData) {
  const sorted = [...rows].sort((a, b) => b.plays - a.plays);
  if (sorted.length <= 9) return sorted.map(({ name, plays }) => ({ name, plays }));
  const rest = sorted.slice(8);
  return [...sorted.slice(0, 8).map(({ name, plays }) => ({ name, plays })),
    { name: t("others", rest.length), plays: rest.reduce((sum, row) => sum + row.plays, 0) }];
}

const receiptHeight = (data: RecapData) => 290 + receiptRows(data).length * 26;

// 종이가 나오는 움직임은 recap.scss의 rc-print가 맡고, 다 나오면 합계가 올라간다.
function drawReceipt(pen: Pen, data: RecapData, now: number) {
  const rows = receiptRows(data);
  const height = receiptHeight(data);
  const { t } = data.copy;
  const unit = t("playUnit");
  box(pen, 0, 0, 264, height - 6, "#ffffff");
  for (let x = 0; x < 264; x += 12) box(pen, x, height - 6, 6, 6, "#ffffff");
  const line = (y: number) => { for (let x = 16; x < 248; x += 12) box(pen, x, y, 6, 2, "#c7c7cc"); };
  logo(pen, 66, 24, 132);
  write(pen, dots(data.dates.today), 132, 66, { size: 12, color: "#8e8e93", align: "center" });
  line(84);
  rows.forEach(({ name, plays }, i) => {
    const y = 108 + i * 26;
    if (!i) box(pen, 8, y - 13, 248, 25, "#ffe05c");
    write(pen, name, 18, y, { size: 13, weight: i ? 500 : 700, max: 180 });
    write(pen, plays.toLocaleString() + unit, 246, y, { size: 14, weight: 700, align: "right" });
  });
  const y = 95 + rows.length * 26;
  line(y + 8);
  write(pen, t("total"), 18, y + 42, { size: 18, weight: 700 });
  write(pen, unit, 246, y + 44, { size: 16, weight: 700, align: "right" });
  write(pen, Math.round(data.total * slow(during(now, 1.8, 0.8))).toLocaleString(), unit ? 224 : 246, y + 40, { size: 36, font: "Galmuri11", align: "right" });
  line(y + 72);
  write(pen, t("refund"), 132, y + 94, { size: 13, color: "#636366", align: "center" });
  for (let x = 34, i = 0; x < 228; i++) {
    const width = [2, 4, 2, 6, 2, 2, 4][i % 7];
    box(pen, x, y + 116, width, 46, ink);
    x += width + [2, 4, 2, 2, 4][i % 5];
  }
}

// 뒷면으로 뜸을 들이다가 뒤집히고, 횟수가 올라간다. 제목은 뒤집힌 뒤에 나온다(recap.scss의 rc-reveal).
function drawType(pen: Pen, { traveler }: RecapData, now: number) {
  if (!traveler) return;
  const turn = during(now, 0.75, 0.4);
  const side = Math.abs(1 - turn * 2);
  if (!side) return;
  pen.translate(145 + jolt(now, 0.45, 0.25, 3), 0);
  pen.scale(side, 1);
  pen.translate(-145, 0);
  // 도트 카드처럼 모서리를 한 칸씩 깎는다.
  box(pen, 6, 0, 278, 446, ink);
  box(pen, 0, 6, 290, 434, ink);
  if (turn < 0.5) {
    box(pen, 6, 6, 278, 434, "#ffffff");
    box(pen, 16, 16, 258, 414, "#d4fc4f");
    place(pen, image("popo"), 85, 130, 120, 127.5);
    logo(pen, 79, 296, 132);
    return;
  }
  box(pen, 6, 6, 278, 434, "#ffffff");
  place(pen, image("type-" + traveler.no), 16, 18, 258, 218);
  box(pen, 18, 252, 62, 24, ink);
  write(pen, "NO." + String(traveler.no).padStart(2, "0"), 49, 265, { size: 12, color: "#ffffff", align: "center" });
  pen.font = "500 24px " + family;
  wrap(pen, traveler.name, 254).forEach((text, i) => write(pen, text, 18, 302 + i * 30, { size: 24, weight: 500 }));
  box(pen, 18, 366, 254, 2, "#e5e5ea");
  write(pen, traveler.label, 18, 402, { size: 14, weight: 500, color: "#636366" });
  write(pen, traveler.unit, 272, 402, { size: 16, weight: 700, align: "right" });
  const unit = traveler.unit ? pen.measureText(traveler.unit).width : -6;
  const grown = traveler.amount * slow(during(now, 1.2, 0.8));
  write(pen, countText(grown, traveler.unit), 266 - unit, 398, { size: 32, font: "Galmuri11", align: "right" });
}

// 찰칵 하고 한 컷씩 찍힌다.
function drawPhotos(pen: Pen, { dates }: RecapData, now: number) {
  box(pen, 0, 0, 204, 528, "#ffffff");
  for (let i = 0; i < 4; i++) {
    const y = 12 + i * 114;
    const since = now - 0.45 - i * 0.5;
    if (since < 0) box(pen, 12, y, 180, 108, "#e5e5ea");
    else {
      place(pen, image("cut-" + (i + 1)), 12, y, 180, 108);
      const flash = 1 - during(since, 0, 0.3);
      if (flash) box(pen, 12, y, 180, 108, `rgba(255, 255, 255, ${flash})`);
    }
  }
  if (now < 2.4) return;
  logo(pen, 40, 472, 124);
  write(pen, dots(dates.end && dates.end < dates.today ? dates.end : dates.today), 102, 509, { size: 12, color: "#8e8e93", align: "center" });
}

type Art = {
  width: number; height: number;
  images: string[];
  // 움직임이 끝나는 시각(초)
  length: number;
  draw: (pen: Pen, data: RecapData, now: number) => void;
};
export const artOf = (card: Card, data: RecapData): Art => ({
  box: { width: 400, height: 528, length: 2.5, draw: drawBox, images: ["box", ...things.map(([name]) => name)].map(image) },
  tickets: { width: 430, height: 474, length: 1.6, draw: drawTickets, images: ["seoul", "home", "stretch"].map(image) },
  passport: {
    width: 376, height: 576, length: data.blank ? 0 : stampAt + data.stamps.length * 0.24, draw: drawPassport,
    images: [wordmark, image("pattern"), portrait(data.color), ...marks.flatMap((_, i) =>
      data.stamps.includes(i + 1) ? [markImage(i, true), markImage(i, false)] : [markImage(i, false)])],
  },
  receipt: { width: 264, height: receiptHeight(data), length: 2.7, draw: drawReceipt, images: [wordmark, image("printer"), image("slot")] },
  type: { width: 290, height: 446, length: 2.1, draw: drawType, images: [wordmark, image("popo"), image("type-" + (data.traveler?.no ?? 1))] },
  photos: { width: 204, height: 528, length: 2.5, draw: drawPhotos, images: [wordmark, ...[1, 2, 3, 4].map(n => image("cut-" + n))] },
}[card]);

type Glow = readonly [x: number, y: number, radius: number, color: string];
type Backdrop = { base: string; color: string; soft: string; glows?: readonly Glow[] };
export const backdrops: Record<Card | "gift", Backdrop> = {
  box: { base: "#20203a", color: "#ffffff", soft: "#c7c7d6" },
  tickets: { base: "#bfe6ff", color: ink, soft: "#3a4a5c", glows: [[95, 20, 330, "#ffe79a"], [0, 72, 340, "#84dcc0"], [100, 96, 360, "#8fb8ff"]] },
  passport: { base: "#f6d9c9", color: ink, soft: "#6b4d40" },
  receipt: { base: "#ffe07a", color: ink, soft: "#6b5516" },
  type: { base: "#3a2390", color: "#ffffff", soft: "#ddd3f7", glows: [[100, 14, 360, "#b0438f"], [0, 62, 380, "#5a3fe0"], [100, 98, 360, "#2f6fc4"]] },
  photos: { base: "#a9d6f5", color: ink, soft: "#3a4a5c", glows: [[100, 16, 340, "#dcb8ff"], [0, 12, 340, "#9fc0ff"], [50, 102, 430, "#a3e081"]] },
  gift: { base: "#16264f", color: "#ffffff", soft: "#bcd3f5" },
};

export const backdropStyle = ({ base, glows = [] }: Backdrop) =>
  [...glows.map(([x, y, radius, color]) => `radial-gradient(circle at ${x}% ${y}%, ${color} 0, ${color}00 ${radius}px)`), base].join(", ");

// 카드가 나오면 움직임을 한 번 재생하고 마지막 모습으로 멈춘다. 돌려주는 함수를 부르면 바로 그만둔다.
export function play(canvas: HTMLCanvasElement, card: Card, data: RecapData, onReady: () => void) {
  const { width, height, images, length, draw } = artOf(card, data);
  const pen = canvas.getContext("2d");
  let request = 0;
  let stopped = false;
  function frame(now: number) {
    if (!pen) return;
    pen.setTransform(3, 0, 0, 3, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.imageSmoothingEnabled = false;
    family = data.copy.font;
    draw(pen, data, now);
  }
  Promise.all([fonts(data), prepare(images)]).then(() => {
    if (stopped) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    frame(still ? Infinity : 0);
    onReady();
    if (still) return;
    let begin: number | undefined;
    let last = 0;
    const tick = (time: number) => {
      begin ??= time;
      // 도트 게임처럼 1초에 15번만 바꿔 뚝뚝 끊기게 움직인다.
      const step = Math.floor((time - begin) / 1000 * 15);
      const over = step / 15 >= length;
      if (over) frame(Infinity);
      else if (step !== last) frame(step / 15);
      last = step;
      if (!over) request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
  }).catch(() => {});
  return () => {
    stopped = true;
    cancelAnimationFrame(request);
  };
}

// 캔버스는 글꼴을 기다려 주지 않으므로 쓸 글자를 먼저 받는다.
async function fonts(data: RecapData) {
  const { t, font } = data.copy;
  const drawn = ["arrived", "leaving", "leavingNone", "passport", "name", "popoName", "nation", "planet", "number", "entry", "exit", "visas", "others", "total", "refund", "playUnit"] as const;
  const text = JSON.stringify([data.words, data.rows, data.traveler, drawn.map(id => t(id))]);
  await Promise.all(["400 12px " + font, "500 14px " + font, "700 28px " + font, "400 36px Galmuri11"].map(face => document.fonts?.load(face, text)));
}

// 저장하거나 공유하는 세로 이미지. 화면의 버튼과 진행 바는 넣지 않는다.
export async function cardImage(card: Card, data: RecapData): Promise<File> {
  const { width, height, images, draw } = artOf(card, data);
  const { base, glows = [], color, soft } = backdrops[card];
  const { title, text } = data.words[card];
  await Promise.all([fonts(data), prepare(images)]);
  const canvas = document.createElement("canvas");
  const [w, h] = [430, 860];
  canvas.width = w * 2.5;
  canvas.height = h * 2.5;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("이미지를 그릴 수 없어요");
  pen.scale(2.5, 2.5);
  box(pen, 0, 0, w, h, base);
  for (const [x, y, radius, tone] of [...glows].reverse()) {
    const glow = pen.createRadialGradient(x / 100 * w, y / 100 * h, 0, x / 100 * w, y / 100 * h, radius);
    glow.addColorStop(0, tone);
    glow.addColorStop(1, tone + "00");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, w, h);
  }
  family = data.copy.font;
  pen.font = "700 28px " + family;
  const lines = wrap(pen, title, 382);
  lines.forEach((line, i) => write(pen, line, 24, 58 + i * 39, { size: 28, weight: 700, color }));
  let top = 58 + lines.length * 39;
  if (text) {
    write(pen, text, 24, top, { size: 15, color: soft, max: 382 });
    top += 21;
  }
  // 남은 자리 가운데에 원래 비율로 놓는다.
  const room = h - top - 40;
  const printer = card === "receipt" ? 56 : 0;
  const scale = Math.min((card === "tickets" ? 430 : 382) / width, (room - printer) / height, 1.25);
  const start = top + (room - printer - height * scale) / 2 + printer;
  pen.save();
  pen.translate((w - width * scale) / 2, start);
  pen.scale(scale, scale);
  pen.imageSmoothingEnabled = false;
  draw(pen, data, Infinity);
  if (printer) {
    place(pen, image("printer"), -2, -62, 268, 67);
    place(pen, image("slot"), -18, -6, 300, 20);
  }
  pen.restore();
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("이미지를 만들지 못했어요");
  return new File([blob], `${data.copy.index ? "SEOUL404" : "서울404"}-${title.split("\n")[0].replace(/[\\/:*?"<>|]/g, "")}.png`, { type: "image/png" });
}
