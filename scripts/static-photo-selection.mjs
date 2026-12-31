import { createHash } from "node:crypto";

// 승격된 사진의 640px 갤러리 캐시와 대표·시트 전송본을 구분한다.
export function sourceKey(path, tag, promoted) {
  const version = (promoted ? "cover:" : "") + path + tag;
  return createHash("sha256").update(version).digest("hex").slice(0, 24);
}

// 이미 교체한 봉은사와 을지로 철공소 골목은 현재 대표 사진을 유지한다.
const keepExistingCover = new Set(["gangnam-03", "euljiro-30"]);

export function selectStaticPhotos(rows) {
  const groups = new Map();
  for (const row of rows) {
    const group = groups.get(row.place_id) ?? [];
    group.push(row);
    groups.set(row.place_id, group);
  }
  return new Map([...groups].map(([id, group]) => {
    const ordered = group.sort((a, b) => a.sort_order - b.sort_order);
    const [legacy, ...extras] = ordered;
    if (legacy.sort_order > 0 && !keepExistingCover.has(id) && legacy.object_path.startsWith(id + "/"))
      return [id, { cover: legacy, gallery: extras }];
    if (legacy.sort_order !== 0 || legacy.object_path !== id + ".webp")
      throw Error("기존 대표 사진 누락 " + id);
    if (keepExistingCover.has(id) || !extras.length) return [id, { cover: legacy, gallery: extras }];
    const [cover, ...gallery] = extras;
    return [id, { cover, gallery }];
  }));
}
