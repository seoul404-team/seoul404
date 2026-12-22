import type { PointerEvent } from "react";
import type { Place } from "./catalog";
import { getPlacePhoto } from "./photos";

export const districtPhotos: Partial<Record<string, string>> = {
  gangnam: "gangnam-03",
  seongsu: "seongsu-07",
  euljiro: "euljiro-27",
};

// 스크롤 도중 스쳐 가는 항목, 잠긴 장소, 도트 미리보기는 요청하지 않는다.
export function photoIntent(id?: string) {
  if (!id) return;
  const load = () => void getPlacePhoto(id);
  return {
    onPointerDown: (e: PointerEvent) => { if (e.pointerType === "mouse" && e.button === 0) load(); },
    onPointerUp: (e: PointerEvent) => { if (e.pointerType !== "mouse") load(); },
    onFocus: load,
  };
}

export function previewIntent(place: Place, locked = false) {
  return photoIntent(!locked && !place.preview ? place.id : undefined);
}
