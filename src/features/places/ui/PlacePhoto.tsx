import { useLayoutEffect, useState, type ComponentProps, type ReactNode } from "react";
import { placePlaceholder, type Place } from "../data/catalog";
import { cachedPhoto, evictPhoto, getPlacePhoto, subscribePhoto } from "../data/photos";
import { takePhotoUrl } from "../data/preparePhoto";
import { PlaceImage } from "./PlaceImage";

type Props = Omit<ComponentProps<"img">, "src" | "onError" | "ref"> & { placeId: string };

type PhotoProps = Props & { pending?: ReactNode };

function Photo({ placeId, pending, ...props }: PhotoProps) {
  const [src, setSrc] = useState<string>();

  useLayoutEffect(() => {
    let revision = 0;
    let url: string | undefined;
    function refresh(removed = false) {
      const current = ++revision;
      function show(blob?: Blob) {
        if (current !== revision) return;
        if (url && !blob && !removed) return;
        if (url) URL.revokeObjectURL(url);
        url = blob && takePhotoUrl(blob);
        setSrc(url ?? placePlaceholder);
      }
      if (removed) return show();
      const cached = cachedPhoto(placeId);
      if (cached) show(cached);
      else void getPlacePhoto(placeId).then(show);
    }
    const unsubscribe = subscribePhoto(placeId, refresh);
    refresh();
    return () => {
      revision++;
      unsubscribe();
      if (url) URL.revokeObjectURL(url);
    };
  }, [placeId]);

  if (!src && pending !== undefined) return pending;
  return (
    <img
      {...props}
      alt={src && src !== placePlaceholder ? props.alt : ""}
      src={src}
      fetchPriority="high"
      decoding="sync"
      data-image-kind="photo"
      data-placeholder={src === placePlaceholder}
      onError={() => {
        if (!src || src === placePlaceholder) return;
        evictPhoto(placeId);
        setSrc(placePlaceholder);
      }}
    />
  );
}

export function PlacePhoto(props: PhotoProps) {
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
