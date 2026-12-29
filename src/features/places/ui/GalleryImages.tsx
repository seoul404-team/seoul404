import { useEffect, useRef, useState } from "react";
import { galleryPaths } from "../data/galleryImages";
import { evictPhoto, galleryPhoto } from "../data/photos";
import type { Place } from "../data/catalog";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import styles from "./GalleryImages.module.scss";

type Props = { place: Place; inline?: boolean; open?: (index: number) => void };

export function GalleryImages(props: Props) {
  return <PlaceGallery key={props.place.id} {...props} />;
}

export function useGalleryPaths(id: string) {
  const [paths, setPaths] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const load = () => {
      void galleryPaths(id).then(result => {
        if (active) setPaths(result);
      }).catch(() => { /* 연결 복구 시 목록을 다시 조회한다. */ });
    };
    load();
    window.addEventListener("online", load);
    return () => {
      active = false;
      window.removeEventListener("online", load);
    };
  }, [id]);
  return paths;
}

function PlaceGallery({ place, inline = false, open }: Props) {
  const { tr, fill } = useDiscoveryCopy();
  const paths = useGalleryPaths(place.id);

  if (!paths.length) return null;
  const photos = paths.map((path, index) =>
    <GalleryPhoto key={path} path={path} alt={fill("{} 사진", tr(place.name)) + " " + (index + 2)} eager={index < 2}
      open={open && (() => open(index + 1))} />
  );
  return inline ? <>{photos}</> : <HorizontalScroll className={styles.gallery} role="region" aria-label={tr("장소 사진")}>{photos}</HorizontalScroll>;
}

export function GalleryPhoto({ path, alt, eager, open }: { path: string; alt: string; eager: boolean; open?: () => void }) {
  const slot = useRef<HTMLSpanElement>(null);
  const [started, setStarted] = useState(eager);
  const [src, setSrc] = useState<string | null>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const node = slot.current;
    if (eager) return setStarted(true);
    if (started || !node) return;
    if (typeof IntersectionObserver === "undefined") return setStarted(true);
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      setStarted(true);
    }, { root: node.parentElement, rootMargin: "0px 48px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, started]);

  useEffect(() => {
    if (!started) return;
    let active = true;
    let url: string | undefined;
    void galleryPhoto(path).then(blob => {
      if (!active) return;
      url = blob && URL.createObjectURL(blob);
      setSrc(url ?? null);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, started, retry]);

  useEffect(() => {
    if (src !== null) return;
    const resume = () => {
      setSrc(undefined);
      setRetry(attempt => attempt + 1);
    };
    window.addEventListener("online", resume);
    return () => window.removeEventListener("online", resume);
  }, [src]);

  if (src === null) return null;
  if (!src) return <span className={styles.pending} data-gallery-pending ref={slot} aria-hidden="true" />;
  const image = <img src={src} decoding="async" draggable={false} data-image-kind="photo" alt={alt} onError={() => {
    evictPhoto(path);
    setSrc(null);
  }} />;
  return open ? <button type="button" aria-haspopup="dialog" onClick={open}>{image}</button> : image;
}
