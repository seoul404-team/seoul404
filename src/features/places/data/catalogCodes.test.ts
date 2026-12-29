import { expect, it, vi } from "vitest";
import snapshot from "./places.snapshot.json";

let rows: unknown[] = [];
vi.mock("../../../shared/api/graphql", () => ({
  graphql: async () => ({
    placesCollection: { edges: rows.map((node) => ({ node })), pageInfo: { hasNextPage: false, endCursor: null } },
  }),
}));

function previousRows() {
  const before: Record<string, string> = { "5-1": "1-4", "5-2": "5-1", "5-3": "5-2", "5-4": "5-3" };
  return snapshot.map((row) => ({ ...row, unlock_game_code: before[row.unlock_game_code ?? ""] ?? row.unlock_game_code }));
}

it("현재 번호와 전환 전의 7개 장소를 같은 해금 조건으로 읽는다", async () => {
  const { fetchPlaceRows } = await import("./catalog");
  rows = snapshot;
  expect(await fetchPlaceRows()).toEqual(snapshot);
  rows = previousRows();
  expect(await fetchPlaceRows()).toEqual(snapshot);
});

it("번호를 보정해도 서버에서 바뀐 설명과 원본 응답은 보존한다", async () => {
  const { fetchPlaceRows } = await import("./catalog");
  const previous = previousRows();
  rows = previous;
  const cliff = previous.find(row => row.id === "cliff")!;
  cliff.summary = "갱신된 설명";
  const result = await fetchPlaceRows();
  expect(result.find(row => row.id === "cliff")).toMatchObject({ summary: cliff.summary, unlock_game_code: "5-1" });
  expect(cliff.unlock_game_code).toBe("1-4");
});

it("번호가 섞이거나 다른 장소의 코드, 권역, 구성에 오류가 있으면 거부한다", async () => {
  const { fetchPlaceRows } = await import("./catalog");
  const previous = previousRows();
  for (const invalid of [
    snapshot.map(row => row.id === "cliff" ? { ...row, unlock_game_code: "1-4" } : row),
    snapshot.map(row => row.id === "euljiro-32" ? { ...row, unlock_game_code: "5-1" } : row),
    previous.map(row => row.id === "euljiro-28" ? { ...row, unlock_game_code: "5-4" } : row),
    previous.map(row => row.id === "ilmi" ? { ...row, unlock_game_code: "1-4" } : row),
    previous.map(row => row.id === "cliff" ? { ...row, area_id: "euljiro" } : row),
    previous.filter(row => row.id !== "cliff"),
    [...previous, previous[0]],
  ]) {
    rows = invalid;
    await expect(fetchPlaceRows()).rejects.toThrow("Invalid place catalogue");
  }
});

it("서버 목록을 반영하면 ID 조회도 갱신된 장소 객체를 반환한다", async () => {
  const catalog = await import("./catalog");
  const previous = catalog.byId("tower");
  rows = snapshot.map(row => row.id === "tower" ? { ...row, summary: "새 안내", tip: "예전 팁" } : row);
  await catalog.loadPlaces();
  const updated = catalog.places.find(place => place.id === "tower");
  expect(updated?.summary).toBe("새 안내");
  // 팁은 번역과 어긋나지 않게 앱의 문구를 유지한다.
  expect(updated?.tip).toBe(previous?.tip);
  expect(updated).not.toBe(previous);
  expect(catalog.byId("tower")).toBe(updated);
});
