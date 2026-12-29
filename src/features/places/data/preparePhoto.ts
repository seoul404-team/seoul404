import type { LoaderFunctionArgs } from "react-router";
import { byId } from "./catalog";
import { getPlacePhoto } from "./photos";

export function preparePhoto({ params }: LoaderFunctionArgs) {
  const id = params.placeId;
  if (!id || !window.placeGallery?.isPublic(id)) return null;
  const place = byId(id);
  if (!place || place.game) return null;

  void getPlacePhoto(id);
  return null;
}
