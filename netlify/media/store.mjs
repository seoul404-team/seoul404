import { getStore } from "@netlify/blobs";
import places from "../../src/features/places/data/places.snapshot.json" with { type: "json" };

export function mediaStore(context) {
  const name = context === "production" ? "place-photos-v1" : "place-photos-preview-v1";
  return getStore(name, { consistency: "strong" });
}

export const groups = new Map();
export const groupOf = new Map();
const counters = new Map();
for (const { id, area_id, unlock_game_code } of places) {
  if (unlock_game_code !== null) continue;
  const area = ["gangnam-03", "seongsu-07", "euljiro-27"].includes(id) ? "covers" : area_id;
  const index = counters.get(area) ?? 0;
  const key = area + "-" + Math.floor(index / 8);
  counters.set(area, index + 1);
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(id);
  groupOf.set(id, key);
}

// 큰 사진들을 앞에 연속 저장해 한 번에 보내고, 뒤에는 바텀시트용 사진을 둔다.
export function slices({ data, metadata }) {
  const photos = new Map();
  let offset = 0;
  let sheet = metadata.bytes;
  for (const [id, [tag, large, small]] of Object.entries(metadata.entries)) {
    photos.set(id, {
      tag, hero: new Uint8Array(data, offset, large),
      sheet: new Uint8Array(data, sheet, small),
    });
    offset += large;
    sheet += small;
  }
  if (offset !== metadata.bytes || sheet !== data.byteLength) throw Error("Incomplete photo group");
  return photos;
}
