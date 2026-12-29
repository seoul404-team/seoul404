import { useEffect, useRef, useState } from "react";
import { HorizontalScroll } from "../../../shared/ui/HorizontalScroll";
import { LineIcon } from "../../../shared/ui/LineIcon";
import type { Place } from "../data/catalog";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { GalleryPhoto, useGalleryPaths } from "./GalleryImages";
import { PlacePhoto } from "./PlacePhoto";
import styles from "./PhotoViewer.module.scss";

// 표지를 첫 장으로 두고 다른 사진을 이어서 크게 본다.
export function PhotoViewer({ place, start, close }: { place: Place; start: number; close: () => void }) {
  const { tr, fill, lang } = useDiscoveryCopy();
  const paths = useGalleryPaths(place.id);
  const dialog = useRef<HTMLDialogElement>(null);
  const placed = useRef(false);
  const [current, setCurrent] = useState(start);
  const total = paths.length + 1;
  const name = fill("{} 사진", tr(place.name));
  const strip = () => dialog.current?.querySelector<HTMLElement>("[data-photo-strip]");

  useEffect(() => {
    const el = dialog.current;
    if (el?.showModal) el.showModal();
    else if (el) el.open = true;
    return () => el?.close?.();
  }, []);
  useEffect(() => {
    const el = strip();
    if (placed.current || !el || total <= start) return;
    placed.current = true;
    el.scrollLeft = start * el.clientWidth;
  }, [start, total]);

  function move(step: number) {
    const el = strip();
    el?.scrollTo?.({ left: (current + step) * el.clientWidth, behavior: "smooth" });
  }
  return (
    <dialog ref={dialog} lang={lang} className={"rm-dialog " + styles.viewer} aria-label={name}
      onCancel={event => { event.preventDefault(); close(); }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}>
      <HorizontalScroll className={styles.strip} data-photo-strip wheel onScroll={event => {
        const { scrollLeft, clientWidth } = event.currentTarget;
        if (placed.current && clientWidth) setCurrent(Math.round(scrollLeft / clientWidth));
      }}>
        <div><PlacePhoto placeId={place.id} alt={name + " 1"} draggable={false} /></div>
        {paths.map((path, index) => <div key={path}><GalleryPhoto path={path} alt={name + " " + (index + 2)} eager /></div>)}
      </HorizontalScroll>
      <span className={styles.count} aria-live="polite">{current < total && `${current + 1} / ${total}`}</span>
      <button type="button" autoFocus className={styles.close} aria-label={tr("닫기")} onClick={close}><LineIcon name="close" /></button>
    </dialog>
  );
}
