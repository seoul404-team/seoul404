import { expect, it } from "vitest";
import { graphql } from "../src/shared/api/graphql";

it.runIf(import.meta.env.MODE === "supabase")(
  "운영 v5.2 게스트 지도에는 검증된 공개 장소만 나오고 원본 스키마는 닫혀 있다",
  async () => {
    const { fetchMapPoints } = await import("../src/features/discover/data/mapPoints");
    const { getSupabase } = await import("../src/shared/api/supabase");
    const { default: places } = await import("../src/features/places/data/places.snapshot.json");
    const { client } = getSupabase();
    expect((await client.auth.getSession()).data.session).toBeNull();
    const points = await fetchMapPoints(new AbortController().signal);
    const pending = new Set(["mangwon-22", "mangwon-23", "euljiro-30"]);
    const expected = places.filter((p) => !p.unlock_game_code && !pending.has(p.id));
    expect(new Set(points.keys())).toEqual(new Set(expected.map((p) => p.id)));
    expect(points.has("books")).toBe(true);
    expect(points.has("cliff")).toBe(false);
    expect(points.get("tower")).toEqual({ lat: 37.5513, lng: 126.98826 });
    expect(points.get("stair")).toEqual({ lat: 37.5463203, lng: 126.9823606 });
    for (const { lat, lng } of points.values()) {
      expect(lat).toBeGreaterThan(37.4);
      expect(lat).toBeLessThan(37.7);
      expect(lng).toBeGreaterThan(126.8);
      expect(lng).toBeLessThan(127.2);
    }
    const raw = await client.schema("seoul404_v52").from("places").select("lat,lng").limit(1);
    expect(raw.error).not.toBeNull();
    expect(raw.data).toBeNull();
  },
  30_000,
);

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
  "실제 Supabase 장소 147곳의 해금 번호와 DB 관리 필드를 비교한다",
  async () => {
    const { fetchPlaceRows } = await import("../src/features/places/data/catalog");
    const { default: snapshot } = await import("../src/features/places/data/places.snapshot.json");
    const rows = await fetchPlaceRows();
    // 팁과 잠금 힌트는 앱에서 번역과 함께 관리한다. 힌트의 유무는 DB와 일치해야 한다.
    for (const { tip: _tip, lock_hint, ...expected } of snapshot) {
      const row = rows.find((r) => r.id === expected.id);
      expect(row).toMatchObject(expected);
      expect(Boolean(row?.lock_hint)).toBe(Boolean(lock_hint));
    }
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
    for (const row of rows) expect(row.object_path === row.place_id + ".webp" ||
      row.object_path.startsWith(row.place_id + "/")).toBe(true);
    expect(rows.length).toBeGreaterThanOrEqual(147);
    expect(new Set(rows.map(row => row.place_id)).size).toBe(147);
    expect(rows.some(row => row.object_path === "market.webp")).toBe(false);
    expect(rows.filter(row => row.place_id === "gangnam-03")).toHaveLength(3);
    expect(rows.some(row => row.object_path === "euljiro-30.webp")).toBe(true);
    const blocked = await client.storage.from("place-images").download("market.webp");
    expect(blocked.error).not.toBeNull();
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

it.runIf(import.meta.env.MODE === "supabase")(
  "게스트가 읽는 남산 필터와 개방 조건은 오프라인 데이터와 같다",
  async () => {
    const { fetchDiscoveryRules } = await import("../src/features/places/api/discoveryRules");
    const { places } = await import("../src/features/places/data/catalog");
    const rules = await fetchDiscoveryRules();
    const namsan = places.filter(p => p.area === "namsan");
    expect(rules.size).toBe(namsan.length);
    for (const place of namsan) {
      const rule = rules.get(place.id);
      expect(new Set(rule?.tags), place.id).toEqual(new Set(place.tags));
      expect(rule?.min_stars, place.id).toBe(place.minStars);
    }
  },
  30_000,
);
