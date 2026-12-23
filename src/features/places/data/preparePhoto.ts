import type { LoaderFunctionArgs } from "react-router";
import { districtPhotos } from "./firstPhoto";
import { places } from "./catalog";
import { getPlacePhoto } from "./photos";

const prepared = new WeakMap<Blob, string>();

// 라우터가 디코딩한 URL을 첫 렌더에서 인계한다. 이동 취소 시에도 URL을 해제한다.
export function takePhotoUrl(blob: Blob) {
  const url = prepared.get(blob);
  prepared.delete(blob);
  return url ?? URL.createObjectURL(blob);
}

export async function preparePhoto({ params, request }: LoaderFunctionArgs) {
  const id = params.placeId ?? districtPhotos[params.districtId ?? ""];
  if (!id || !window.placeGallery?.isPublic(id)) return null;
  const place = places.find(p => p.id === id);
  if (!place || place.game || (params.placeId && place.preview && !new URL(request.url).pathname.endsWith("/detail"))) return null;

  async function decode(key: string) {
    const blob = await getPlacePhoto(key);
    if (!blob || request.signal.aborted || prepared.has(blob) || !Image.prototype.decode) return;
    const image = new Image();
    const url = URL.createObjectURL(blob);
    image.src = url;
    prepared.set(blob, url);
    setTimeout(() => {
      if (prepared.get(blob) === url) URL.revokeObjectURL(takePhotoUrl(blob));
    }, 2000);
    await image.decode().catch(() => undefined);
  }

  // 느린 연결에서도 화면 이동을 과도하게 지연시키지 않는다.
  await Promise.race([decode(id), new Promise(resolve => setTimeout(resolve, 120))]);
  return null;
}
