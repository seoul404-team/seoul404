import { roadAt, roadLength } from "../data/mapPoints";

type Paint = (x: number, y: number, color: string, width?: number, height?: number) => void;

// 도트를 한 칸씩 칠한 뒤, 같은 색이 이어진 칸을 묶어 SVG 주소로 만든다.
function pixelArt(width: number, height: number, draw: (paint: Paint) => void) {
  const cells: string[] = new Array(width * height).fill("");
  draw((x, y, color, w = 1, h = 1) => {
    for (let b = Math.max(0, y); b < Math.min(height, y + h); b++)
      for (let a = Math.max(0, x); a < Math.min(width, x + w); a++) cells[b * width + a] = color;
  });
  const paths = new Map<string, string>();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; ) {
      const color = cells[y * width + x];
      const from = x;
      while (x < width && cells[y * width + x] === color) x++;
      if (color) paths.set(color, (paths.get(color) ?? "") + `M${from} ${y}h${x - from}v1H${from}z`);
    }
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
  done: { face: "#d4fc4f", light: "#f1ffb8", side: "#8cb31e", line: ink },
  open: { face: "#ffffff", light: "#ffffff", side: "#b4b4bd", line: ink },
  locked: { face: "#9a9aa4", light: "#b8b8c0", side: "#62626c", line: "#34343c" },
};
export type StageKind = keyof typeof faces;

const stamp = (paint: Paint, rows: string[], x: number, y: number, color: (cell: string) => string) =>
  rows.forEach((row, b) => [...row].forEach((cell, a) => {
    if (cell !== ".") paint(x + a, y + b, color(cell));
  }));

const pictures = new Map<string, string>();
// 게임 버튼 그림(34 × 42도트). 둥근 버튼 아래 자리에는 화면에서 별 세 개를 겹친다.
export function stagePicture(number: string, kind: StageKind, ring = false) {
  const key = [number, kind, ring].join();
  const saved = pictures.get(key);
  if (saved) return saved;
  const { face, light, side, line } = faces[kind];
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

// 게임 버튼 옆 말풍선(13 × 12도트). 대사는 점 세 개, 컷씬은 재생 세모이고 본 뒤에는 흐려진다.
export function bubblePicture(kind: "talk" | "comic", seen: boolean, flipped: boolean) {
  const key = [kind, seen, flipped].join();
  const saved = pictures.get(key);
  if (saved) return saved;
  const fill = kind === "comic" ? (seen ? "#c9b56a" : "#ffe05c") : seen ? "#b8b8c0" : "#ffffff";
  const picture = pixelArt(13, 12, (paint) => {
    const bubble = (color: string, x: number, y: number, w: number, h: number) =>
      paint(flipped ? 13 - x - w : x, y, color, w, h);
    bubble(ink, 1, 0, 11, 9);
    bubble(ink, 0, 1, 13, 7);
    bubble(ink, 2, 9, 4, 1);
    bubble(ink, 2, 10, 3, 1);
    bubble(ink, 2, 11, 2, 1);
    bubble(fill, 2, 1, 9, 7);
    bubble(fill, 1, 2, 11, 5);
    bubble(fill, 3, 8, 2, 1);
    bubble(fill, 3, 9, 1, 2);
    if (kind === "talk") for (const x of [3, 6, 9]) paint(x, 4, ink);
    else {
      paint(5, 2, ink, 1, 5);
      paint(6, 3, ink, 2, 3);
      paint(8, 4, ink);
    }
  });
  pictures.set(key, picture);
  return picture;
}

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
