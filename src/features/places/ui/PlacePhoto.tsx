import { useLayoutEffect, useState, type ComponentProps, type ReactNode } from "react";
import type { Place } from "../data/catalog";
import { cachedPhoto, evictPhoto, getPlacePhoto, subscribePhoto } from "../data/photos";
import { PlaceImage } from "./PlaceImage";

type Props = Omit<ComponentProps<"img">, "src" | "onError" | "ref"> & { placeId: string };

type PhotoProps = Props & { pending?: ReactNode };

function Photo({ placeId, pending, ...props }: PhotoProps) {
  const [src, setSrc] = useState<string | null>();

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
        setSrc(url ?? null);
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

  if (src === null) return null;
  if (!src) return pending ?? null;
  return (
    <img
      {...props}
      src={src}
      fetchPriority="high"
      decoding="sync"
      data-image-kind="photo"
      onError={() => {
        evictPhoto(placeId);
        setSrc(null);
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
