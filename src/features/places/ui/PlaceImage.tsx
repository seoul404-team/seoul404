import { useState, type ComponentProps } from "react";
import pin from "./icons/pin.svg?inline";
import { placeArtSrc, placePlaceholder } from "../data/catalog";

type Props = Omit<ComponentProps<"img">, "src" | "onError"> & {
  src: string;
  fallback?: string;
};

// 정적 이미지 요청에 실패해도 깨진 이미지 대신 동일 장소의 썸네일/기존 핀을 표시합니다.
function ImageWithFallback({ src, fallback, ...props }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const current = [src, fallback, placePlaceholder].find((url) => url && !failed.includes(url));
  return (
    <img
      {...props}
      src={current ? placeArtSrc(current) : pin}
      data-art={current}
      data-placeholder={!current || current === placePlaceholder}
      data-fallback={current !== src}
      onError={() => current && setFailed((previous) => [...previous, current])}
    />
  );
}

export function PlaceImage(props: Props) {
  return <ImageWithFallback key={props.src} {...props} />;
}
