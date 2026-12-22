import { expect, it } from "vitest";
import { graphql } from "../src/shared/api/graphql";

// npm run test:supabase 로만 실행합니다. 테이블이나 테스트 계정이 필요 없습니다.
it.runIf(import.meta.env.MODE === "supabase")(
  "Supabase GraphQL 서버에서 루트 타입을 조회한다",
  async () => {
    const data = await graphql<{ __typename: string }>("query Seoul404Health { __typename }");
    expect(data.__typename).toBe("Query");
  },
  20_000,
);

it.runIf(import.meta.env.MODE === "supabase")(
  "실제 Supabase 장소 카탈로그의 149개 원본 행과 모든 필드를 읽는다",
  async () => {
    const { fetchPlaceRows } = await import("../src/features/places/data/catalog");
    const { default: snapshot } = await import("../src/features/places/data/places.snapshot.json");
    const rows = await fetchPlaceRows();
    for (const expected of snapshot) expect(rows.find((r) => r.id === expected.id)).toEqual(expected);
    expect(rows.length).toBeGreaterThanOrEqual(snapshot.length);
  },
  90_000,
);

it.runIf(import.meta.env.MODE === "supabase")(
  "게스트가 등록된 장소 사진 경로와 WebP 파일을 읽을 수 있다",
  async () => {
    const { getPlacePhoto } = await import("../src/features/places/data/photos");
    const { getSupabase } = await import("../src/shared/api/supabase");
    const { client } = getSupabase();
    expect((await client.auth.getSession()).data.session).toBeNull();
    const { data: rows } = await client.from("place_images").select("place_id,object_path").throwOnError();
    for (const row of rows) expect(row.object_path).toBe(row.place_id + ".webp");
    expect(rows.length).toBeGreaterThanOrEqual(149);
    expect(rows.find((row) => row.place_id === "market")?.object_path).toBe("market.webp");
    const { error } = await client.from("place_images").select("source_url").limit(1);
    expect(error).not.toBeNull();
    for (const id of ["market", "hotteok", "gangnam-03"]) {
      const blob = await getPlacePhoto(id);
      expect(blob?.type).toBe("image/webp");
      const bytes = new Uint8Array(await blob!.arrayBuffer());
      expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("RIFF");
      expect(new TextDecoder().decode(bytes.slice(8, 12))).toBe("WEBP");
    }
  },
  90_000,
);

it.runIf(import.meta.env.MODE === "supabase")(
  "게스트가 로컬 아이콘과 같은 이름의 WebP와 잠금 실루엣을 읽을 수 있다",
  async () => {
    const { getSupabase } = await import("../src/shared/api/supabase");
    const { default: places } = await import("../src/features/places/data/places.snapshot.json");
    const icons = import.meta.glob("/public/v8/pixels/*.webp");
    const { data, error } = await getSupabase().client
      .from("place_pixel_icons")
      .select("place_id,locked,filename,webp");
    expect(error).toBeNull();
    for (const p of places) {
      for (const locked of p.unlock_game_code ? [false, true] : [false]) {
        const icon = data?.find((r) => r.place_id === p.id && r.locked === locked);
        const filename = p.id + (locked ? "-locked.webp" : ".webp");
        expect(icon?.filename).toBe(filename);
        expect(icons["/public/v8/pixels/" + filename]).toBeDefined();
        // PostgreSQL bytea의 hex 표현에서 RIFF, WEBP 헤더 확인
        expect(icon?.webp).toMatch(/^\\x52494646[0-9a-f]{8}57454250/);
      }
    }
  },
  30_000,
);
