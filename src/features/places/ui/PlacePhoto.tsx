import { useLayoutEffect, useState, type ComponentProps, type ReactNode } from "react";
import { byId, placePlaceholder, type Place } from "../data/catalog";
import { cachedPhoto, evictPhoto, getPlacePhoto, subscribePhoto } from "../data/photos";
import { PlaceImage } from "./PlaceImage";

type Props = Omit<ComponentProps<"img">, "src" | "onError" | "ref"> & { placeId: string };

type PhotoProps = Props & { pending?: ReactNode; photoOnly?: boolean };

function Photo({ placeId, pending, photoOnly, ...props }: PhotoProps) {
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
        url = blob && URL.createObjectURL(blob);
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
  if (photoOnly && src === placePlaceholder) return null;
  const fallback = src === placePlaceholder && window.placeGallery?.staticPhotos && byId(placeId)?.thumb;
  if (fallback) return <PlaceImage {...props} src={fallback} data-image-kind="pixel" />;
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

// 지도 핀처럼 도트가 정해진 자리에만 쓴다.
export function PlaceVisual({ place, src = place.thumb, ...props }: Omit<Props, "placeId"> & {
  place: Place;
  src?: string;
}) {
  return <PlaceImage {...props} src={src} data-image-kind="pixel" />;
}
