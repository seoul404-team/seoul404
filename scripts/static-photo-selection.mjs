import { createHash } from "node:crypto";

// 승격된 사진의 640px 갤러리 캐시와 대표·시트 전송본을 구분한다.
export function sourceKey(path, tag, promoted) {
  const version = (promoted ? "cover:" : "") + path + tag;
  return createHash("sha256").update(version).digest("hex").slice(0, 24);
}

// 등록 순서 0은 기존 대표 사진이다. 같은 장소의 추가 사진 중 가장 앞선 한 장을 승격한다.
export function selectStaticPhotos(rows) {
  const groups = new Map();
  for (const row of rows) {
    const group = groups.get(row.place_id) ?? [];
    group.push(row);
    groups.set(row.place_id, group);
  }
  return new Map([...groups].map(([id, group]) => {
    const ordered = group.sort((a, b) => a.sort_order - b.sort_order);
    const [legacy, cover = legacy, ...gallery] = ordered;
    if (legacy.sort_order !== 0 || legacy.object_path !== id + ".webp")
      throw Error("기존 대표 사진 누락 " + id);
    return [id, { cover, gallery }];
  }));
}
