import type { PointerEvent } from "react";
import type { Place } from "./catalog";
import { getPlacePhoto } from "./photos";
export { districtPhotos } from "./firstPhoto";

export function canPrefetch() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  return !connection?.saveData && !connection?.effectiveType?.endsWith("2g");
}

export function photoIntent(id?: string) {
  if (!id) return;
  const load = () => void getPlacePhoto(id);
  return {
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse" && canPrefetch()) load(); },
    onPointerDown: (e: PointerEvent) => { if (e.button === 0 && (e.pointerType === "mouse" || canPrefetch())) load(); },
    onFocus: load,
  };
}

export function previewIntent(place: Place, locked = false) {
  if (locked || place.preview) return;
  return { "data-preview-photo": place.id, ...photoIntent(place.id) };
}
