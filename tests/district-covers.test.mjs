import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import manifest from "../supabase/seed/place_images.manifest.json";

it.each(["gangnam-03", "seongsu-07", "euljiro-27"])(
  "%s 동네 표지는 별도 크롭 없이 Storage 등록본과 동일하다",
  (id) => {
    const photo = manifest.find((row) => row.place_id === id);
    const file = readFileSync(`public/v8/places/${id}.webp`);
    expect(createHash("sha256").update(file).digest("hex")).toBe(photo.sha256);
  },
);
