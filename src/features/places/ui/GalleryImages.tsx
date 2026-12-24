import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { useCallback, useEffect, useRef, useState } from "react";
import { galleryImages, type GalleryImage } from "../data/galleryImages";
import type { Place } from "../data/catalog";
import styles from "./GalleryImages.module.scss";

export function GalleryImages({ place, inline = false }: { place: Place; inline?: boolean }) {
  return <PlaceGallery key={place.id} place={place} inline={inline} />;
}

function PlaceGallery({ place, inline }: { place: Place; inline: boolean }) {
  const { tr, fill } = useDiscoveryCopy();
  const [images, setImages] = useState<GalleryImage[]>([]);
  const active = useRef(false);
  const retried = useRef(new Set<string>());
  const load = useCallback((renew = false) => {
    void galleryImages(place.id, renew).then(result => {
      if (active.current) setImages(result);
    }).catch(() => { /* 연결 복구 시 목록을 다시 조회한다. */ });
  }, [place.id]);

  useEffect(() => {
    active.current = true;
    load();
    const resume = () => {
      const renew = retried.current.size > 0;
      retried.current.clear();
      load(renew);
    };
    window.addEventListener("online", resume);
    return () => {
      active.current = false;
      window.removeEventListener("online", resume);
    };
  }, [load]);

  if (!images.length) return null;
  const photos = images.map(({ path, url }, index) => (
    <img key={path} src={url} loading="lazy" fetchPriority="low" decoding="async" draggable={false}
      data-image-kind="photo" alt={fill("{} 사진", tr(place.name)) + " " + (index + 2)}
      onError={() => {
        if (retried.current.has(path)) return;
        retried.current.add(path);
        load(true);
      }} />
  ));
  return inline ? <>{photos}</> : <div className={styles.gallery} role="region" aria-label={tr("장소 사진")}>{photos}</div>;
}
