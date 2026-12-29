// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { graphql } from "../../../shared/api/graphql";
import { usePlaces } from "./catalog";
import snapshot from "./places.snapshot.json";

vi.mock("../../../shared/api/graphql", () => ({ graphql: vi.fn() }));
vi.mock("../api/discoveryRules", () => ({ fetchDiscoveryRules: async () => new Map() }));
afterEach(cleanup);

it("스냅샷을 구독만 하는 동안 요청하지 않고 첫 소비 화면의 갱신 결과를 모두 공유한다", async () => {
  const first = { ...snapshot[0], summary: "갱신 확인" };
  vi.mocked(graphql).mockResolvedValue({
    placesCollection: {
      edges: [first, ...snapshot.slice(1)].map(node => ({ node })),
      pageInfo: { hasNextPage: false, endCursor: null },
    },
  });
  const observer = renderHook(() => usePlaces({ refresh: false }));
  expect(observer.result.current[0].summary).toBe(snapshot[0].summary);
  expect(graphql).not.toHaveBeenCalled();

  const consumer = renderHook(() => usePlaces());
  renderHook(() => usePlaces());
  await waitFor(() => expect(observer.result.current[0].summary).toBe(first.summary));
  expect(consumer.result.current).toBe(observer.result.current);
  expect(graphql).toHaveBeenCalledTimes(1);
});
