import type { PointerEvent } from "react";
import type { Place } from "./catalog";
import { prepareGallery } from "./galleryImages";
import { getPlacePhoto } from "./photos";
export { districtPhotos } from "./firstPhoto";

export function canPrefetch() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  return !connection?.saveData && !connection?.effectiveType?.endsWith("2g");
}

export function photoIntent(id?: string, { gallery = false } = {}) {
  if (!id) return;
  const load = () => void getPlacePhoto(id);
  const select = () => {
    load();
    if (gallery && canPrefetch()) void prepareGallery(id);
  };
  return {
    onPointerEnter: (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !canPrefetch()) return;
      if (gallery && window.placeGallery?.isPublic(id)) select();
      else load();
    },
    onPointerDown: (e: PointerEvent) => { if (e.button === 0 && (e.pointerType === "mouse" || canPrefetch())) select(); },
    onFocus: select,
  };
}

export function previewIntent(place: Place, locked = false) {
  if (locked || place.preview) return;
  return photoIntent(place.id);
}
