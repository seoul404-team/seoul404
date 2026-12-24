import { createHash } from "node:crypto";
import { galleryWidth, heroWidth, openPhoto, webPhoto } from "../netlify/media/resize.mjs";

const formats = { jpeg: ["jpg", "image/jpeg"], png: ["png", "image/png"],
  webp: ["webp", "image/webp"], heif: ["avif", "image/avif"] };
const imageLimit = 50 * 1024 * 1024;
export const photoHash = bytes => createHash("sha256").update(bytes).digest("hex");

export async function preparePhoto(bytes, path, order) {
  if (!bytes.length || bytes.length > imageLimit) throw Error("원본은 50 MiB까지 업로드할 수 있습니다.");
  const image = await openPhoto(bytes);
  const meta = await image.metadata();
  const format = formats[meta.format];
  if (!format || (meta.format === "heif" && meta.compression !== "av1") || (meta.pages ?? 1) !== 1)
    throw Error("정지 JPEG, PNG, WebP 또는 AVIF 사진을 사용하세요.");

  const digest = photoHash(bytes);
  const { data, info } = await webPhoto(image, order === 0 ? heroWidth : galleryWidth);
  return {
    original: bytes, contentType: format[1], web: data,
    fields: {
      original_path: path + "/" + digest + "." + format[0],
      width_px: info.width, height_px: info.height, byte_size: data.length, sha256: photoHash(data),
    },
  };
}

async function read(bucket, path, expected) {
  const { data, error } = await bucket.download(path);
  if (error) throw Error("사진을 읽을 수 없습니다.");
  const bytes = Buffer.from(await data.arrayBuffer());
  if (photoHash(bytes) !== expected) throw Error("사진 해시가 등록 정보와 다릅니다.");
  return bytes;
}

async function writePhoto(bucket, path, bytes, contentType, upsert) {
  const { error } = await bucket.upload(path, bytes, { contentType, upsert, cacheControl: "60" });
  if (!error) return;
  // 같은 파일이 이미 올라갔거나, 응답을 잃고 다시 실행한 경우를 수용한다.
  try { await read(bucket, path, photoHash(bytes)); }
  catch { throw Error("저장된 사진을 확인할 수 없습니다."); }
}

export function photoUpload(client) {
  const web = client.storage.from("place-images");
  const originals = client.storage.from("place-image-originals");
  const table = () => client.from("place_images");
  const select = "place_id,sort_order,object_path,original_path,sha256,byte_size";
  const slot = (query, row) => query.eq("place_id", row.place_id).eq("sort_order", row.sort_order);
  async function saveOriginal(photo) {
    const path = photo.fields.original_path;
    await writePhoto(originals, path, photo.original, photo.contentType, false);
    await read(originals, path, photoHash(photo.original));
  }
  async function serve(row, photo) {
    await writePhoto(web, row.object_path, photo.web, "image/webp", true);
    await slot(table().update(photo.fields), row).eq("original_path", photo.fields.original_path)
      .select("object_path").single().throwOnError();
  }
  return {
    async * rows(hiddenIds) {
      for (let offset = 0; ; offset += 100) {
        let query = table().select(select).order("object_path").range(offset, offset + 99);
        if (hiddenIds) query = query.in("place_id", hiddenIds);
        const { data } = await query.throwOnError();
        yield* data;
        if (data.length < 100) return;
      }
    },
    async backfill(row, apply) {
      const archive = row.original_path;
      const digest = archive?.match(/\/([a-f0-9]{64})\.[a-z]+$/)?.[1];
      const bytes = digest ? await read(originals, archive, digest) : await read(web, row.object_path, row.sha256);
      const photo = await preparePhoto(bytes, row.object_path, row.sort_order);
      if (archive && photo.fields.original_path !== archive) throw Error("등록된 원본 경로를 재현할 수 없습니다.");
      if (apply) {
        if (!archive) {
          await saveOriginal(photo);
          // 원본과 웹 파일을 연결한 뒤 교체한다. 교체가 중단돼도 재시도는 보관 원본에서 시작한다.
          await slot(table().update({ original_path: photo.fields.original_path }), row)
            .eq("sha256", row.sha256).is("original_path", null).select("object_path").single().throwOnError();
        }
        await serve(row, photo);
      }
      return { original: bytes.length, web: photo.web.length };
    },
    async upload(row, bytes, apply) {
      const photo = await preparePhoto(bytes, row.object_path, row.sort_order);
      const { data: previous } = await slot(table().select(select), row).maybeSingle().throwOnError();
      if (previous && (previous.object_path !== row.object_path || previous.original_path !== photo.fields.original_path))
        throw Error("이미 사용 중인 순서입니다. 기존 사진은 backfill로 변환하세요.");
      if (apply) {
        await saveOriginal(photo);
        if (!previous) await table().insert({ ...row, ...photo.fields }).throwOnError();
        await serve(row, photo);
      }
      return { original: bytes.length, web: photo.web.length };
    },
  };
}
