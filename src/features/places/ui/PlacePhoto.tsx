import { useEffect, useState, type ComponentProps } from "react";
import { placePlaceholder, type Place } from "../data/catalog";
import { getPlacePhoto } from "../data/photos";
import { byId } from "../model/place";
import { PlaceImage } from "./PlaceImage";

const localPhotos = new Set(
  Object.keys(import.meta.glob("/public/v8/places/*.webp")).map((path) => path.slice("/public".length)),
);
export function localPlacePhoto(id: string) {
  const path = `/v8/places/${id}.webp`;
  return localPhotos.has(path) ? path : undefined;
}

type Props = Omit<ComponentProps<"img">, "src" | "onError" | "ref"> & { placeId: string };

function Photo({ placeId, ...props }: Props) {
  const [remote, setRemote] = useState<string>();
  const fallback = localPlacePhoto(placeId) ?? byId(placeId)?.thumb ?? placePlaceholder;

  useEffect(() => {
    let active = true;
    let url: string | undefined;
    void getPlacePhoto(placeId).then((blob) => {
      if (!active || !blob) return;
      url = URL.createObjectURL(blob);
      setRemote(url);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [placeId]);

  return (
    <PlaceImage
      {...props}
      fetchPriority="high"
      src={remote ?? fallback}
      fallback={fallback}
      data-image-kind={remote || !fallback.startsWith("/v8/pixels/") ? "photo" : "pixel"}
      decoding="async"
    />
  );
}

export function PlacePhoto(props: Props) {
  return <Photo key={props.placeId} {...props} />;
}

// 시안의 원화·도트 컷은 지정된 위치에 그대로 두고, 사진이 필요한 슬롯만 Storage와 연결한다.
export function PlaceVisual({ place, src = place.thumb, preview = false, ...props }: Omit<Props, "placeId"> & {
  place: Place;
  src?: string;
  preview?: boolean;
}) {
  if (src.startsWith("/v8/travel/") || src.startsWith("/v8/discover/")) {
    return <PlaceImage {...props} src={src} data-image-kind="illustration" />;
  }
  if (preview) return <PlacePhoto {...props} placeId={place.id} />;
  return <PlaceImage {...props} src={src} data-image-kind="pixel" />;
}
