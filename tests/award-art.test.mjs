import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { achievements } from "../src/features/collection/model/achievements";

it("업적마다 서로 다른 그림과 달성 전 그림이 하나씩 있다", () => {
  const ids = achievements({ best: {}, highs: {}, plays: {}, stars: 0, cleared: () => false }).map(award => award.id);
  const files = ids.flatMap(id => [id + ".webp", id + "-locked.webp"]);
  expect(readdirSync("public/v8/awards").sort()).toEqual([...files].sort());
  expect(new Set(files.map(file => readFileSync("public/v8/awards/" + file, "base64"))).size).toBe(files.length);
});
