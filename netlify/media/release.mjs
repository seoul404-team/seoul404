import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync, gunzipSync } from "node:zlib";
import places from "../../src/features/places/data/places.snapshot.json" with { type: "json" };
import contacts from "../../src/features/my/data/embassy.snapshot.json" with { type: "json" };

export const storeName = "seoul404-static-v1";
export const releaseKey = "current.json.gz";
const root = ".static";
const digest = bytes => createHash("sha256").update(bytes).digest("hex").slice(0, 24);

function validate({ photos, rules, points, phones }) {
  const ids = new Set(places.map(p => p.id));
  if (Object.keys(photos).length !== ids.size || places.some(p => !photos[p.id]))
    throw Error("정적 사진과 장소 목록이 다릅니다.");
  for (const rows of [rules, points]) {
    if (!rows.length || new Set(rows.map(row => row.id)).size !== rows.length || rows.some(row => !ids.has(row.id)))
      throw Error("분류 또는 지도 좌표 목록 오류");
  }
  if (rules.some(r => !Array.isArray(r.tags) || ![1, 2, 3].includes(r.min_stars)) ||
    points.some(p => !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) ||
    Object.keys(contacts).some(code => !phones[code]?.trim())) throw Error("정적 데이터 오류");
  const files = new Set(Object.values(photos).flatMap(p => [p.hero, p.sheet, ...p.gallery]));
  for (const name of files) {
    if (!/^[a-f0-9]{24}\.webp$/.test(name)) throw Error("잘못된 사진 경로");
  }
  return files;
}

export function verifyPhoto(name, bytes) {
  if (digest(bytes) + ".webp" !== name) throw Error("사진 내용 불일치 " + name);
}

// 사진과 목록을 한 객체로 교체해 빌드 중에도 서로 다른 버전이 섞이지 않는다.
export async function packRelease() {
  const manifest = JSON.parse(await readFile(root + "/manifest.json", "utf8"));
  const photos = {};
  for (const name of validate(manifest)) {
    const bytes = await readFile(root + "/media/" + name);
    verifyPhoto(name, bytes);
    photos[name] = bytes.toString("base64");
  }
  return gzipSync(JSON.stringify({ manifest, photos }), { level: 1 });
}

export async function restoreRelease(data) {
  if (!data) throw Error("공용 저장소에 검증된 정적 자료가 없습니다.");
  const { manifest, photos } = JSON.parse(gunzipSync(Buffer.from(data), { maxOutputLength: 128 * 1024 * 1024 }));
  const files = validate(manifest);
  if (Object.keys(photos).length !== files.size) throw Error("정적 사진 개수 불일치");
  await mkdir(root + "/media", { recursive: true });
  for (const name of files) {
    const bytes = Buffer.from(photos[name], "base64");
    verifyPhoto(name, bytes);
    await writeFile(root + "/media/" + name, bytes);
  }
  for (const [key, names] of Object.entries(manifest.sources ?? {})) {
    if (!/^[a-f0-9]{24}$/.test(key) || !Array.isArray(names) || !names.length || names.some(name => !files.has(name)))
      throw Error("원본 버전 기록 오류");
    await writeFile(root + "/" + key + ".json", JSON.stringify(names));
  }
  await writeFile(root + "/manifest.json", JSON.stringify(manifest));
  console.log("공용 자료 확인", files.size, "개");
}
