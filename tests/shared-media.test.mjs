// @vitest-environment node
import { expect, it, vi } from "vitest";
import { gzipSync } from "node:zlib";
import { getStore } from "@netlify/blobs";
import { onPreBuild } from "../netlify/media/index.js";
import { restoreRelease } from "../netlify/media/release.mjs";
import places from "../src/features/places/data/places.snapshot.json" with { type: "json" };
import phones from "../src/features/my/data/embassy.snapshot.json" with { type: "json" };

vi.mock("@netlify/blobs", () => ({ getStore: vi.fn() }));

it("배포는 공용 자료만 읽고, 누락 시 Supabase로 재시도하지 않는다", async () => {
  const get = vi.fn().mockResolvedValue(null);
  vi.mocked(getStore).mockReturnValue({ get });
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  try {
    await expect(onPreBuild({ constants: { IS_LOCAL: false } })).rejects.toThrow("공용 저장소");
    expect(getStore).toHaveBeenCalledWith({ name: "seoul404-static-v1", consistency: "strong" });
    expect(get).toHaveBeenCalledExactlyOnceWith("current.json.gz", { type: "arrayBuffer" });
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("숨은 명소가 누락된 자료는 배포하지 않는다", async () => {
  const photos = Object.fromEntries(places.filter(p => !p.unlock_game_code).map(p => [p.id, {}]));
  const data = gzipSync(JSON.stringify({ manifest: { photos, phones }, photos: {} }));
  await expect(restoreRelease(data)).rejects.toThrow("장소 목록");
});
