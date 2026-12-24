import { expect, it, vi } from "vitest";
import snapshot from "./places.snapshot.json";

let rows: unknown[] = [];
vi.mock("../../../shared/api/graphql", () => ({
  graphql: async () => ({
    placesCollection: { edges: rows.map((node) => ({ node })), pageInfo: { hasNextPage: false, endCursor: null } },
  }),
}));

it("지금 번호의 DB 응답만 쓰고, 번호를 바꾸기 전의 응답은 버린다", async () => {
  const { fetchPlaceRows } = await import("./catalog");
  rows = snapshot;
  expect(await fetchPlaceRows()).toHaveLength(snapshot.length);

  const before: Record<string, string> = { "5-1": "1-4", "5-2": "5-1", "5-3": "5-2", "5-4": "5-3" };
  rows = snapshot.map((row) => ({ ...row, unlock_game_code: before[row.unlock_game_code ?? ""] ?? row.unlock_game_code }));
  await expect(fetchPlaceRows()).rejects.toThrow("Invalid place catalogue");
});
