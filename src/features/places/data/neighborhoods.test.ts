import { expect, it } from "vitest";
import { namsanGroups } from "./neighborhoods";
import snapshot from "./places.snapshot.json";

it("남산 지도에서 타워와 숨은 명소를 제외한 모든 공개 장소를 한 번씩만 묶는다", () => {
  const publicIds = snapshot
    .filter((row) => row.area_id === "namsan" && row.id !== "tower" && !row.unlock_game_code)
    .map((row) => row.id);
  const groupedIds = namsanGroups.flatMap((group) => group.ids);
  expect(groupedIds.sort()).toEqual(publicIds.sort());
  expect(new Set(namsanGroups.map((group) => group.id)).size).toBe(namsanGroups.length);
});

it("남산의 네 그룹은 시안의 장소 수와 대표 장소를 유지한다", () => {
  const members = Object.fromEntries(namsanGroups.map(({ name, ids }) => [name, ids]));
  expect(members["회현·명동"]).toHaveLength(6);
  expect(members["회현·명동"]).toContain("cable");
  expect([...members["필동·장충"]].sort()).toEqual(["bakery", "hanok"]);
  expect([...members["후암동"]].sort()).toEqual(["huam", "huam-art", "stair"]);
  expect(members["해방촌"]).toHaveLength(11);
  expect(members["해방촌"]).toContain("market-shinheung");
});
