import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { games } from "../src/features/games/data/games";
import { achievements } from "../src/features/collection/model/achievements";

it("업적마다 서로 다른 그림과 달성 전 그림이 하나씩 있다", () => {
  const ids = achievements({ best: {}, highs: {}, plays: {}, stars: 0, cleared: () => false }).map(award => award.id);
  const files = ids.flatMap(id => [id + ".webp", id + "-locked.webp"]);
  expect(readdirSync("public/v8/awards").sort()).toEqual([...files].sort());
  // 별 모양 업적은 실루엣이 같으므로 달성한 그림만 서로 다른지 본다.
  expect(new Set(ids.map(id => readFileSync("public/v8/awards/" + id + ".webp", "base64"))).size).toBe(ids.length);
});

it("게임마다 물건 카드 그림과 잠긴 실루엣이 하나씩 있다", () => {
  const files = games.flatMap(({ code }) => [code + ".webp", code + "-locked.webp"]);
  expect(readdirSync("public/v8/items").sort()).toEqual(files.sort());
});
