import type { LoaderFunctionArgs } from "react-router";
import { places } from "./catalog";
import { getPlacePhoto } from "./photos";

export function preparePhoto({ params, request }: LoaderFunctionArgs) {
  const id = params.placeId;
  if (!id || !window.placeGallery?.isPublic(id)) return null;
  const place = places.find(p => p.id === id);
  if (!place || place.game || (place.preview && !new URL(request.url).pathname.endsWith("/detail"))) return null;

  void getPlacePhoto(id);
  return null;
}
