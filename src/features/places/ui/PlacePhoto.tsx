import { useLayoutEffect, useState, type ComponentProps } from "react";
import { placePlaceholder, type Place } from "../data/catalog";
import { cachedPhoto, evictPhoto, getPlacePhoto } from "../data/photos";
import { PlaceImage } from "./PlaceImage";

type Props = Omit<ComponentProps<"img">, "src" | "onError" | "ref"> & { placeId: string };

function Photo({ placeId, ...props }: Props) {
  const [src, setSrc] = useState<string>();

  useLayoutEffect(() => {
    let active = true;
    let url: string | undefined;
    function show(blob?: Blob) {
      if (!active) return;
      if (blob) url = URL.createObjectURL(blob);
      setSrc(url ?? placePlaceholder);
    }
    // 캐시 적중 시 첫 페인트 전에 설정하고, 응답 대기 중에는 영역만 확보한다.
    const cached = cachedPhoto(placeId);
    if (cached) show(cached);
    else void getPlacePhoto(placeId).then(show);
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [placeId]);

  return (
    <img
      {...props}
      src={src}
      fetchPriority="high"
      decoding="async"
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
