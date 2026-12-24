import { chapters, games, type GameCode } from "../../games";

// 게임 원화의 길. 402 × 3600 기준이며 아래(남산)에서 위(을지로)로 이어진다.
// 세 번째 값이 있으면 그 자리에 게임 버튼이 놓인다.
const waypoints: [x: number, y: number, code?: GameCode][] = [
  [126, 3338, "1-1"], [160, 3296], [190, 3262], [208, 3222, "1-2"], [224, 3160], [234, 3108, "1-3"],
  [250, 3030], [264, 2962, "2-1"], [280, 2898], [296, 2850], [308, 2800], [322, 2734], [324, 2684, "2-2"],
  [324, 2552, "2-3"], [322, 2448], [298, 2410], [226, 2380, "3-1"], [172, 2356], [146, 2322],
  [130, 2276, "3-2"], [112, 2190], [98, 2110, "bonus-1"], [120, 2060], [162, 2012], [226, 1976],
  [266, 1938, "4-1"], [292, 1888], [306, 1838], [302, 1790, "4-2"], [294, 1732], [284, 1676, "4-3"],
  [272, 1600], [258, 1540], [208, 1500], [150, 1458], [122, 1414], [120, 1340, "1-4"], [124, 1240],
  [140, 1124, "5-1"], [164, 1052], [204, 990, "5-2"], [236, 936], [254, 880, "5-3"],
];

type Point = { x: number; y: number; distance: number; code?: GameCode };
const road: Point[] = [];
for (const [x, y, code] of waypoints) {
  const before = road.at(-1);
  const distance = before ? before.distance + Math.hypot(x - before.x, y - before.y) : 0;
  road.push({ x, y, distance, code });
}
export const roadLength = road.at(-1)!.distance;

const stop = (code: GameCode) => road.find((point) => point.code === code) ?? road[0];
export const roadDistance = (code: GameCode) => stop(code).distance;

export function roadAt(distance: number) {
  const found = road.findIndex((point, i) => i > 0 && point.distance >= distance);
  const i = found < 0 ? road.length - 1 : found;
  const a = road[i - 1], b = road[i];
  const t = Math.min(1, Math.max(0, (distance - a.distance) / (b.distance - a.distance)));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export const toMapPosition = ({ x, y }: { x: number; y: number }) => ({
  left: (x / 402) * 100 + "%",
  top: (y / 3600) * 100 + "%",
});
export const mapPosition = (code: GameCode) => toMapPosition(stop(code));

// 앞 동네의 마지막 게임과 이 동네의 첫 게임 사이
function chapterEdge(chapter: number) {
  const first = games.findIndex((game) => game.chapter === chapter);
  return (stop(games[first - 1].code).y + stop(games[first].code).y) / 2;
}

// 아직 열리지 않은 동네를 덮는다. 마지막 동네까지 열리면 맨 위 하늘 쪽만 남는다.
export function fogHeight(openChapter: number) {
  const edge = openChapter < chapters.length
    ? chapterEdge(openChapter + 1)
    : stop(games.at(-1)!.code).y - 44;
  return (edge / 3600) * 100 + "%";
}

export function chapterAt(y: number) {
  let chapter = 1;
  while (chapter < chapters.length && y < chapterEdge(chapter + 1)) chapter++;
  return chapter;
}
