import { popoColors } from "../../../shared/assets/popo";
import { roadAt, roadLength } from "../data/mapPoints";

type Paint = (x: number, y: number, color: string, width?: number, height?: number) => void;

// 도트를 한 칸씩 칠한 뒤, 같은 색이 이어진 칸을 묶어 SVG 주소로 만든다.
function pixelArt(width: number, height: number, draw: (paint: Paint) => void) {
  const rows: string[][] = [];
  draw((x, y, color, w = 1, h = 1) => {
    for (let b = Math.max(0, y); b < Math.min(height, y + h); b++) {
      const row = rows[b] ??= [];
      for (let a = Math.max(0, x); a < Math.min(width, x + w); a++) row[a] = color;
    }
  });
  const paths = new Map<string, string>();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const color = row[x];
      const from = x;
      while (x < row.length && row[x] === color) x++;
      if (color) paths.set(color, (paths.get(color) ?? "") + `M${from} ${y}h${x - from}v1H${from}z`);
    }
  });
  const body = [...paths].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join("");
  return "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>`,
  );
}

const ink = "#1c1c1e";
const digits: Record<string, string[]> = {
  "1": [".##..", "###..", ".##..", ".##..", ".##..", ".##..", "####."],
  "2": ["####.", "...##", "...##", ".###.", "##...", "##...", "#####"],
  "3": ["####.", "...##", "...##", ".###.", "...##", "...##", "####."],
  "4": ["...##", "..###", ".#.##", "#..##", "#####", "...##", "...##"],
  "5": ["#####", "##...", "####.", "...##", "...##", "#..##", ".###."],
  "-": ["...", "...", "...", "###", "...", "...", "..."],
};
const lock = ["..####..", ".#....#.", ".#....#.", "########", "########", "###..###", "###..###", "########"];
const faces = {
  open: { face: "#ffffff", light: "#ffffff", side: "#b4b4bd", line: ink },
  locked: { face: "#9a9aa4", light: "#b8b8c0", side: "#62626c", line: "#34343c" },
};
export type StageKind = keyof typeof faces | "done";

const stamp = (paint: Paint, rows: string[], x: number, y: number, color: (cell: string) => string) =>
  rows.forEach((row, b) => [...row].forEach((cell, a) => {
    if (cell !== ".") paint(x + a, y + b, color(cell));
  }));

const pictures = new Map<string, string>();
// 게임 버튼 그림(34 × 42도트). 둥근 버튼 아래 자리에는 화면에서 별 세 개를 겹친다.
export function stagePicture(number: string, kind: StageKind, ring = false, popo = 0) {
  const key = [number, kind, ring, kind === "done" && popo].join();
  const saved = pictures.get(key);
  if (saved) return saved;
  // 완료한 버튼은 고른 포포의 색으로 칠한다.
  const { glow, soft, glowSide } = popoColors[popo] ?? popoColors[0];
  const { face, light, side, line } = kind === "done" ? { face: glow, light: soft, side: glowSide, line: ink } : faces[kind];
  const picture = pixelArt(34, 42, (paint) => {
    const oval = (cy: number, rx: number, ry: number, color: string) => {
      for (let b = -ry; b <= ry; b++) {
        const w = Math.round(rx * Math.sqrt(1 - (b / (ry + 0.4)) ** 2));
        paint(17 - w, cy + b, color, w * 2);
      }
    };
    if (ring) {
      oval(17, 17, 15, ink);
      oval(17, 16, 14, "#ffffff");
      oval(17, 15, 13, "#893fff");
    }
    oval(18, 14, 12, line);
    oval(15, 14, 12, line);
    oval(18, 13, 11, side);
    oval(15, 13, 11, light);
    oval(16, 12, 10, face);
    if (kind === "locked") return stamp(paint, lock, 13, 11, () => line);
    let x = 17 - Math.floor([...number].reduce((sum, c) => sum + digits[c][0].length + 1, -1) / 2);
    for (const c of number) {
      stamp(paint, digits[c], x, 12, () => line);
      x += digits[c][0].length + 1;
    }
  });
  pictures.set(key, picture);
  return picture;
}

// 게임 버튼 옆 말풍선(19 × 17도트). 대사는 점 세 개, 컷씬은 재생 세모이고 본 뒤에는 조금 연해진다.
export function bubblePicture(kind: "talk" | "comic", seen: boolean, flipped: boolean) {
  const key = [kind, seen, flipped].join();
  const saved = pictures.get(key);
  if (saved) return saved;
  const fill = kind === "comic" ? (seen ? "#f3dc86" : "#ffe05c") : seen ? "#dcdce2" : "#ffffff";
  const picture = pixelArt(19, 17, (paint) => {
    const bubble = (color: string, x: number, y: number, w: number, h: number) =>
      paint(flipped ? 19 - x - w : x, y, color, w, h);
    bubble(ink, 1, 0, 17, 13);
    bubble(ink, 0, 1, 19, 11);
    bubble(ink, 3, 13, 5, 1);
    bubble(ink, 3, 14, 4, 1);
    bubble(ink, 3, 15, 3, 1);
    bubble(ink, 3, 16, 2, 1);
    bubble(fill, 2, 1, 15, 11);
    bubble(fill, 1, 2, 17, 9);
    bubble(fill, 4, 12, 3, 1);
    bubble(fill, 4, 13, 2, 1);
    bubble(fill, 4, 14, 1, 1);
    if (kind === "talk") for (const x of [4, 8, 12]) paint(x, 5, ink, 3, 3);
    else for (let i = 0; i < 4; i++) paint(7 + i * 2, 3 + i, ink, 2, 7 - i * 2);
  });
  pictures.set(key, picture);
  return picture;
}

// 아직 안 본 이야기에 붙는 빨간 점(8 × 8도트)
export const newDot = pixelArt(8, 8, (paint) => {
  for (const [x, w] of [[2, 4], [1, 6], [0, 8]]) paint(x, 2 - x, ink, w, 4 + x * 2);
  paint(2, 1, "#ff4d4d", 4, 6);
  paint(1, 2, "#ff4d4d", 6, 4);
  paint(2, 5, "#c92f3c", 4, 2);
  paint(2, 2, "#ffc2c2", 2, 1);
});

// 인트로·엔딩의 둥근 창틀(44 × 44도트). 가운데는 비어 있어 장면이 비친다.
const filmFrame = (face: string, light: string, side: string) => pixelArt(44, 44, (paint) => {
  for (let y = 0; y < 44; y++)
    for (let x = 0; x < 44; x++) {
      const far = Math.hypot(x - 21.5, y - 21.5);
      if (far > 22 || far < 18.1) continue;
      const edge = far > 20.6 || far < 19.1;
      paint(x, y, edge ? ink : y < 9 ? light : y > 33 ? side : face);
    }
});
export const filmFrames = {
  open: filmFrame("#ffe05c", "#fff3b0", "#d9a520"),
  locked: filmFrame("#dcdce2", "#ffffff", "#a4a4ae"),
};

// 창 안의 재생 표시(13 × 15도트)
export const playMark = pixelArt(13, 15, (paint) => {
  for (let i = 0; i < 6; i++) paint(i * 2, i, ink, 3, 15 - i * 2);
  for (let i = 0; i < 5; i++) paint(1 + i * 2, 2 + i, "#ffffff", 2, 11 - i * 2);
});

// 건물과 간판을 지나는 구간에는 징검다리를 놓지 않는다.
const covered = [[2864, 2906], [2122, 2264], [1546, 1626], [1142, 1224]];
export const steppingStones = pixelArt(201, 1800, (paint) => {
  for (let distance = 0; distance < roadLength; distance += 18) {
    const { x, y } = roadAt(distance);
    if (covered.some(([from, to]) => y > from && y < to)) continue;
    const a = Math.round(x / 2) - 1, b = Math.round(y / 2) - 1;
    paint(a - 1, b, ink, 5, 3);
    paint(a, b - 1, ink, 3, 5);
    paint(a, b, "#ffffff", 3, 3);
  }
});
