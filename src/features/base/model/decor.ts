import { games, starsPerItem } from "../../games";

export const categories = ["착용", "서울템", "가구", "벽지", "바닥"];

export const decor = [
  ["갓", "노리개", "선글라스", "한복"],
  games.map((g) => g.item),
  ["벤치", "망원경"],
  ["은색", "하늘색", "보라색"],
  ["은색 바닥", "연두 바닥", "분홍 바닥"],
];

export const itemGroup = (name: string) => decor.findIndex((group) => group.includes(name));

// 저장된 배치가 남아 있어도 현재 획득한 아이템만 기지와 꾸미기에 표시한다.
export function availableDecor(saved: string[], stars: number, cleared: (code: string) => boolean) {
  const owned = new Set([
    ...decor[0].filter((_, i) => stars >= i * starsPerItem),
    ...games.filter((game) => cleared(game.code)).map((game) => game.item),
    ...decor.slice(2).flat(),
  ]);
  const placed = new Set(saved.filter((name) => owned.has(name)));
  const equipped = [...placed];
  for (const name of placed) {
    if (saved.includes("flip:" + name)) equipped.push("flip:" + name);
  }
  return { owned, equipped };
}
